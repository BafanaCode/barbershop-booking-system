/**
 * @jest-environment node
 */
import fs from "fs";
import http from "http";
import path from "path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
} from "firebase/firestore";

if (typeof global.fetch !== "function") {
  global.fetch = (url, options = {}) =>
    new Promise((resolve, reject) => {
      const parsed = new URL(url);
      const headers = {};
      if (options.headers) {
        if (typeof options.headers.forEach === "function") {
          options.headers.forEach((v, k) => {
            headers[k] = v;
          });
        } else {
          Object.assign(headers, options.headers);
        }
      }
      const body =
        options.body == null
          ? null
          : typeof options.body === "string" || Buffer.isBuffer(options.body)
          ? options.body
          : Buffer.from(options.body);
      if (body && !headers["content-length"] && !headers["Content-Length"]) {
        headers["Content-Length"] = Buffer.byteLength(body);
      }

      const req = http.request(
        {
          hostname: parsed.hostname,
          port: parsed.port || 80,
          path: parsed.pathname + parsed.search,
          method: options.method || "GET",
          headers,
        },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              statusText: res.statusMessage || "",
              headers: {
                get: (name) => res.headers[name.toLowerCase()] || null,
              },
              text: async () => text,
              json: async () => JSON.parse(text || "{}"),
            });
          });
        }
      );
      req.on("error", reject);
      if (body) req.write(body);
      req.end();
    });
}

jest.setTimeout(30000);

const PROJECT_ID = "barberz-eaaa8";
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;
const describeIfEmulator = EMULATOR_HOST ? describe : describe.skip;

let testEnv;

beforeAll(async () => {
  if (!EMULATOR_HOST) return;
  setLogLevel("error");
  const [host, portStr] = EMULATOR_HOST.split(":");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8"),
      host,
      port: Number(portStr) || 8080,
    },
  });
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (!testEnv) return;
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", "cust1"), {
      fullName: "Thabo Mokoena",
      email: "thabo@example.com",
      phone: "0821112222",
      role: "customer",
    });
    await setDoc(doc(db, "users", "cust2"), {
      fullName: "Sipho Dlamini",
      email: "sipho@example.com",
      phone: "0823334444",
      role: "customer",
    });
    await setDoc(doc(db, "users", "barb1"), {
      fullName: "Mike Johnson",
      email: "mike@barberz.com",
      role: "barber",
    });
    await setDoc(doc(db, "users", "barb2"), {
      fullName: "Alex Rodriguez",
      email: "alex@barberz.com",
      role: "barber",
    });
    await setDoc(doc(db, "users", "admin1"), {
      fullName: "Shop Admin",
      email: "admin@barberz.com",
      role: "admin",
    });
    await setDoc(doc(db, "services", "svc1"), {
      name: "Classic Cut",
      price: 150,
      duration: "30 min",
      active: true,
    });
    await setDoc(doc(db, "services", "svcPkg"), {
      name: "Full Package",
      price: 320,
      duration: "90 min",
      active: true,
    });
    await setDoc(doc(db, "services", "svcDraft"), {
      name: "Draft Cut",
      price: 100,
      duration: "30 min",
      active: false,
    });
    await setDoc(doc(db, "barbers", "barberDoc1"), {
      name: "Mike Johnson",
      uid: "barb1",
      active: true,
    });
    await setDoc(doc(db, "products", "prod1"), {
      name: "Beard Oil",
      price: 120,
      active: true,
    });
    await setDoc(doc(db, "products", "prodDraft"), {
      name: "Draft Balm",
      price: 150,
      active: false,
    });
  });
});

describeIfEmulator("BarberZ Firestore Security Rules (Emulator)", () => {
  test("unauthenticated users cannot read private collections or write anything", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, "services", "svc1")));
    await assertSucceeds(getDoc(doc(db, "barbers", "barberDoc1")));
    await assertSucceeds(getDoc(doc(db, "products", "prod1")));

    await assertFails(getDoc(doc(db, "users", "cust1")));
    await assertFails(getDoc(doc(db, "bookings", "bk1")));
    await assertFails(getDoc(doc(db, "bookingSlots", "s1")));
    await assertFails(getDoc(doc(db, "orders", "ord1")));
    await assertFails(getDoc(doc(db, "auditLogs", "log1")));
    await assertFails(
      setDoc(doc(db, "services", "svc2"), { name: "Hack", price: 1 })
    );
  });

  test("users collection enforces customer-only registration, ownership, and blocks role escalation", async () => {
    const newDb = testEnv.authenticatedContext("newCust").firestore();
    await assertSucceeds(
      setDoc(doc(newDb, "users", "newCust"), {
        fullName: "New Customer",
        email: "new@example.com",
        phone: "0820001111",
        role: "customer",
      })
    );

    const escalDb = testEnv.authenticatedContext("escalUser").firestore();
    await assertFails(
      setDoc(doc(escalDb, "users", "escalUser"), {
        fullName: "Evil User",
        email: "evil@example.com",
        role: "admin",
      })
    );
    await assertFails(
      setDoc(doc(escalDb, "users", "escalUser"), {
        fullName: "Evil Barber",
        email: "evilb@example.com",
        role: "barber",
      })
    );
    await assertFails(
      setDoc(doc(escalDb, "customers", "escalUser"), {
        fullName: "Legacy Escalation",
        email: "evilc@example.com",
        role: "admin",
      })
    );

    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    await assertSucceeds(getDoc(doc(cust1Db, "users", "cust1")));
    await assertFails(getDoc(doc(cust1Db, "users", "cust2")));
    await assertFails(
      updateDoc(doc(cust1Db, "users", "cust2"), { role: "admin" })
    );
    await assertFails(
      setDoc(doc(cust1Db, "customers", "cust1"), { role: "admin" })
    );
    await assertSucceeds(
      updateDoc(doc(cust1Db, "users", "cust1"), {
        fullName: "Thabo M.",
        phone: "0829998888",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(cust1Db, "users", "cust1"), { role: "admin" })
    );
    await assertFails(
      updateDoc(doc(cust1Db, "users", "cust1"), {
        memberSince: "2020-01-01T00:00:00Z",
      })
    );
  });

  test("atomic multi-slot booking succeeds and prevents incomplete, orphaned, or duplicate locks", async () => {
    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    const cust2Db = testEnv.authenticatedContext("cust2").firestore();

    // Valid 90-minute booking with 3 atomic slot locks
    const slotIds = [
      "barb1__2026-12-22__1000",
      "barb1__2026-12-22__1030",
      "barb1__2026-12-22__1100",
    ];
    await assertSucceeds(
      runTransaction(cust1Db, async (tx) => {
        slotIds.forEach((id) =>
          tx.set(doc(cust1Db, "bookingSlots", id), {
            barberKey: "barb1",
            date: "2026-12-22",
            bookingId: "bk-90m",
            userId: "cust1",
            createdAt: serverTimestamp(),
          })
        );
        tx.set(doc(cust1Db, "bookings", "bk-90m"), {
          userId: "cust1",
          userEmail: "thabo@example.com",
          customerName: "Thabo Mokoena",
          service: {
            id: "svcPkg",
            name: "Full Package",
            price: 320,
            duration: "90 min",
            durationMin: 90,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberUid: "barb1",
          barberKey: "barb1",
          date: "2026-12-22",
          time: "10:00 AM",
          slotIds,
          status: "pending",
          createdAt: serverTimestamp(),
        });
      })
    );

    // Artificially low price on booking must fail
    await assertFails(
      runTransaction(cust2Db, async (tx) => {
        const badSlots = [
          "barb1__2026-12-28__1000",
          "barb1__2026-12-28__1030",
          "barb1__2026-12-28__1100",
        ];
        badSlots.forEach((id) =>
          tx.set(doc(cust2Db, "bookingSlots", id), {
            barberKey: "barb1",
            date: "2026-12-28",
            bookingId: "bk-cheap",
            userId: "cust2",
          })
        );
        tx.set(doc(cust2Db, "bookings", "bk-cheap"), {
          userId: "cust2",
          service: {
            id: "svcPkg",
            name: "Full Package",
            price: 1,
            duration: "90 min",
            durationMin: 90,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-28",
          time: "10:00 AM",
          slotIds: badSlots,
          status: "pending",
        });
      })
    );

    // Manipulated duration on booking must fail
    await assertFails(
      runTransaction(cust2Db, async (tx) => {
        tx.set(doc(cust2Db, "bookingSlots", "barb1__2026-12-29__1000"), {
          barberKey: "barb1",
          date: "2026-12-29",
          bookingId: "bk-short",
          userId: "cust2",
        });
        tx.set(doc(cust2Db, "bookings", "bk-short"), {
          userId: "cust2",
          service: {
            id: "svcPkg",
            name: "Full Package",
            price: 320,
            duration: "90 min",
            durationMin: 30,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-29",
          time: "10:00 AM",
          slotIds: ["barb1__2026-12-29__1000"],
          status: "pending",
        });
      })
    );

    // Inactive/draft service booking must fail
    await assertFails(
      runTransaction(cust2Db, async (tx) => {
        tx.set(doc(cust2Db, "bookingSlots", "barb1__2026-12-30__1000"), {
          barberKey: "barb1",
          date: "2026-12-30",
          bookingId: "bk-draft",
          userId: "cust2",
        });
        tx.set(doc(cust2Db, "bookings", "bk-draft"), {
          userId: "cust2",
          service: {
            id: "svcDraft",
            name: "Draft Cut",
            price: 100,
            duration: "30 min",
            durationMin: 30,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-30",
          time: "10:00 AM",
          slotIds: ["barb1__2026-12-30__1000"],
          status: "pending",
        });
      })
    );

    // Incomplete multi-slot booking (90 min but only 1 slot) must fail
    await assertFails(
      runTransaction(cust2Db, async (tx) => {
        tx.set(doc(cust2Db, "bookingSlots", "barb1__2026-12-23__1000"), {
          barberKey: "barb1",
          date: "2026-12-23",
          bookingId: "bk-bad",
          userId: "cust2",
        });
        tx.set(doc(cust2Db, "bookings", "bk-bad"), {
          userId: "cust2",
          service: {
            id: "svcPkg",
            name: "Full Package",
            price: 320,
            duration: "90 min",
            durationMin: 90,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-23",
          time: "10:00 AM",
          slotIds: ["barb1__2026-12-23__1000"],
          status: "pending",
        });
      })
    );

    // Updating service price later preserves historical booking price
    const adminDb = testEnv.authenticatedContext("admin1").firestore();
    await assertSucceeds(updateDoc(doc(adminDb, "services", "svcPkg"), { price: 400 }));
    const historicalSnap = await getDoc(doc(cust1Db, "bookings", "bk-90m"));
    expect(historicalSnap.data().service.price).toBe(320);

    // Orphaned bookingSlot without a matching booking must fail
    await assertFails(
      setDoc(doc(cust2Db, "bookingSlots", "barb1__2026-12-24__1000"), {
        barberKey: "barb1",
        date: "2026-12-24",
        bookingId: "non-existent",
        userId: "cust2",
      })
    );

    // Overlapping slot lock by cust2 must fail (slot update/overwrite forbidden)
    await assertFails(
      setDoc(doc(cust2Db, "bookingSlots", "barb1__2026-12-22__1030"), {
        barberKey: "barb1",
        date: "2026-12-22",
        bookingId: "bk-overlap",
        userId: "cust2",
      })
    );

    // cust2 cannot read cust1's booking or delete cust1's slot lock
    await assertFails(getDoc(doc(cust2Db, "bookings", "bk-90m")));
    await assertFails(
      deleteDoc(doc(cust2Db, "bookingSlots", "barb1__2026-12-22__1000"))
    );
  });

  test("customer cancellation releases locks, blocks price tampering, and admin can reassign", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "bookings", "bk-1"), {
        userId: "cust1",
        service: { name: "Classic Cut", price: 150, duration: "30 min", durationMin: 30 },
        barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
        barberUid: "barb1",
        barberKey: "barb1",
        date: "2026-12-25",
        time: "9:00 AM",
        slotIds: ["barb1__2026-12-25__0900"],
        status: "pending",
      });
      await setDoc(doc(db, "bookingSlots", "barb1__2026-12-25__0900"), {
        barberKey: "barb1",
        date: "2026-12-25",
        bookingId: "bk-1",
        userId: "cust1",
      });
    });

    const cust1Db = testEnv.authenticatedContext("cust1").firestore();

    // Cannot tamper with service price while cancelling
    await assertFails(
      updateDoc(doc(cust1Db, "bookings", "bk-1"), {
        status: "cancelled",
        service: { name: "Classic Cut", price: 0, durationMin: 30 },
      })
    );

    // Cannot delete active slot before cancelling
    await assertFails(
      deleteDoc(doc(cust1Db, "bookingSlots", "barb1__2026-12-25__0900"))
    );

    // Legitimate cancel then slot release succeeds
    await assertSucceeds(
      updateDoc(doc(cust1Db, "bookings", "bk-1"), {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      deleteDoc(doc(cust1Db, "bookingSlots", "barb1__2026-12-25__0900"))
    );

    // Admin reassignment moves lock atomically
    const adminDb = testEnv.authenticatedContext("admin1").firestore();
    await assertSucceeds(
      runTransaction(adminDb, async (tx) => {
        tx.set(doc(adminDb, "bookingSlots", "barb2__2026-12-25__0900"), {
          barberKey: "barb2",
          date: "2026-12-25",
          bookingId: "bk-1",
          userId: "cust1",
        });
        tx.update(doc(adminDb, "bookings", "bk-1"), {
          barber: { id: "barb2", uid: "barb2", name: "Alex Rodriguez" },
          barberUid: "barb2",
          barberKey: "barb2",
          slotIds: ["barb2__2026-12-25__0900"],
          status: "pending",
        });
      })
    );
  });

  test("barber permissions are scoped to assigned bookings only", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "bookings", "bk-b1"), {
        userId: "cust1",
        service: { name: "Classic Cut", price: 150, durationMin: 30 },
        barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
        barberUid: "barb1",
        barberKey: "barb1",
        date: "2026-12-26",
        time: "9:00 AM",
        slotIds: ["barb1__2026-12-26__0900"],
        status: "pending",
      });
      await setDoc(doc(db, "bookings", "bk-b2"), {
        userId: "cust2",
        service: { name: "Classic Cut", price: 150, durationMin: 30 },
        barber: { id: "barb2", uid: "barb2", name: "Alex Rodriguez" },
        barberUid: "barb2",
        barberKey: "barb2",
        date: "2026-12-26",
        time: "10:00 AM",
        slotIds: ["barb2__2026-12-26__1000"],
        status: "pending",
      });
    });

    const barb1Db = testEnv.authenticatedContext("barb1").firestore();
    await assertSucceeds(getDoc(doc(barb1Db, "bookings", "bk-b1")));
    await assertSucceeds(
      updateDoc(doc(barb1Db, "bookings", "bk-b1"), {
        status: "confirmed",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(barb1Db, "bookings", "bk-b1"), {
        status: "completed",
        service: { name: "Free", price: 0 },
      })
    );
    await assertFails(getDoc(doc(barb1Db, "bookings", "bk-b2")));
    await assertFails(
      updateDoc(doc(barb1Db, "bookings", "bk-b2"), { status: "confirmed" })
    );
  });

  test("orders enforce pending/unpaid creation, ownership, and admin-only settlement", async () => {
    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    const cust2Db = testEnv.authenticatedContext("cust2").firestore();
    const adminDb = testEnv.authenticatedContext("admin1").firestore();

    await assertSucceeds(
      setDoc(doc(cust1Db, "orders", "ord-1"), {
        orderNumber: "BZ-1001",
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 120, quantity: 2 }],
        total: 240,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // Manipulated product price must fail
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-cheap"), {
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 1, quantity: 2 }],
        total: 2,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // Incorrect order total must fail
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-total"), {
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 120, quantity: 2 }],
        total: 100,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // Invalid quantities (0, -1, 1.5) must fail
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-qty0"), {
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 120, quantity: 0 }],
        total: 0,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-qty-frac"), {
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 120, quantity: 1.5 }],
        total: 180,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // Inactive product order must fail
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-draft"), {
        customerId: "cust1",
        items: [{ productId: "prodDraft", name: "Draft Balm", price: 150, quantity: 1 }],
        total: 150,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // Cannot create pre-paid order
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-bad"), {
        customerId: "cust1",
        items: [{ productId: "prod1", name: "Beard Oil", price: 120, quantity: 1 }],
        total: 120,
        status: "pending",
        paymentStatus: "paid",
      })
    );

    await assertSucceeds(getDoc(doc(cust1Db, "orders", "ord-1")));
    await assertFails(getDoc(doc(cust2Db, "orders", "ord-1")));
    await assertFails(
      updateDoc(doc(cust1Db, "orders", "ord-1"), { paymentStatus: "paid" })
    );
    await assertSucceeds(
      updateDoc(doc(adminDb, "orders", "ord-1"), {
        status: "completed",
        paymentStatus: "paid",
      })
    );
  });

  test("boundary: 6-slot (180 min) booking succeeds, incomplete 6-slot fails, and malformed legacy strings cannot bypass", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "services", "svc180"), {
        name: "Executive Grooming",
        price: "$120",
        duration: "180 min",
        active: true,
      });
      await setDoc(doc(db, "services", "svcBadStr"), {
        name: "Broken Service",
        price: "free",
        duration: "30 min",
        active: true,
      });
      await setDoc(doc(db, "services", "svcMultiDot"), {
        name: "Malformed Price",
        price: "12.34.56",
        duration: "30 min",
        active: true,
      });
    });

    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    const sixSlots = [
      "barb1__2026-12-27__0900",
      "barb1__2026-12-27__0930",
      "barb1__2026-12-27__1000",
      "barb1__2026-12-27__1030",
      "barb1__2026-12-27__1100",
      "barb1__2026-12-27__1130",
    ];

    // 1. Six-slot 180-min booking with legacy "$120" string price
    await assertSucceeds(
      runTransaction(cust1Db, async (tx) => {
        sixSlots.forEach((id) =>
          tx.set(doc(cust1Db, "bookingSlots", id), {
            barberKey: "barb1",
            date: "2026-12-27",
            bookingId: "bk-180m",
            userId: "cust1",
          })
        );
        tx.set(doc(cust1Db, "bookings", "bk-180m"), {
          userId: "cust1",
          service: {
            id: "svc180",
            name: "Executive Grooming",
            price: 120,
            duration: "180 min",
            durationMin: 180,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-27",
          time: "9:00 AM",
          slotIds: sixSlots,
          status: "pending",
        });
      })
    );

    // 2. Incomplete 6-slot booking (only 5 locks created) must fail
    const fiveSlots = sixSlots.slice(0, 5).map((s) => s.replace("27", "28"));
    await assertFails(
      runTransaction(cust1Db, async (tx) => {
        fiveSlots.forEach((id) =>
          tx.set(doc(cust1Db, "bookingSlots", id), {
            barberKey: "barb1",
            date: "2026-12-28",
            bookingId: "bk-180m-bad",
            userId: "cust1",
          })
        );
        tx.set(doc(cust1Db, "bookings", "bk-180m-bad"), {
          userId: "cust1",
          service: {
            id: "svc180",
            name: "Executive Grooming",
            price: 120,
            duration: "180 min",
            durationMin: 180,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-28",
          time: "9:00 AM",
          slotIds: [...fiveSlots, "barb1__2026-12-28__1130"],
          status: "pending",
        });
      })
    );

    // 6. Malformed legacy string prices cannot bypass price validation
    await assertFails(
      runTransaction(cust1Db, async (tx) => {
        tx.set(doc(cust1Db, "bookingSlots", "barb1__2026-12-29__0900"), {
          barberKey: "barb1",
          date: "2026-12-29",
          bookingId: "bk-free",
          userId: "cust1",
        });
        tx.set(doc(cust1Db, "bookings", "bk-free"), {
          userId: "cust1",
          service: {
            id: "svcBadStr",
            name: "Broken Service",
            price: 0,
            duration: "30 min",
            durationMin: 30,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-29",
          time: "9:00 AM",
          slotIds: ["barb1__2026-12-29__0900"],
          status: "pending",
        });
      })
    );
    await assertFails(
      runTransaction(cust1Db, async (tx) => {
        tx.set(doc(cust1Db, "bookingSlots", "barb1__2026-12-29__1000"), {
          barberKey: "barb1",
          date: "2026-12-29",
          bookingId: "bk-multidot",
          userId: "cust1",
        });
        tx.set(doc(cust1Db, "bookings", "bk-multidot"), {
          userId: "cust1",
          service: {
            id: "svcMultiDot",
            name: "Malformed Price",
            price: 12.34,
            duration: "30 min",
            durationMin: 30,
          },
          barber: { id: "barb1", uid: "barb1", name: "Mike Johnson" },
          barberKey: "barb1",
          date: "2026-12-29",
          time: "10:00 AM",
          slotIds: ["barb1__2026-12-29__1000"],
          status: "pending",
        });
      })
    );
  });

  test("boundary: 10-item order succeeds, 11-item order fails, and negative/oversized quantities fail", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      for (let i = 1; i <= 11; i++) {
        await setDoc(doc(db, "products", `p${i}`), {
          name: `Product ${i}`,
          price: 10 * i,
          active: true,
        });
      }
    });

    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    const tenItems = Array.from({ length: 10 }, (_, idx) => ({
      productId: `p${idx + 1}`,
      name: `Product ${idx + 1}`,
      price: 10 * (idx + 1),
      quantity: 1,
    }));
    const tenTotal = tenItems.reduce((s, x) => s + x.price * x.quantity, 0);

    // 3. 10-item order succeeds
    await assertSucceeds(
      setDoc(doc(cust1Db, "orders", "ord-10"), {
        customerId: "cust1",
        items: tenItems,
        total: tenTotal,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // 4. 11-item order is rejected
    const elevenItems = [
      ...tenItems,
      { productId: "p11", name: "Product 11", price: 110, quantity: 1 },
    ];
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-11"), {
        customerId: "cust1",
        items: elevenItems,
        total: tenTotal + 110,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );

    // 5. Negative and excessively large (>50) quantities are rejected
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-neg"), {
        customerId: "cust1",
        items: [{ productId: "p1", name: "Product 1", price: 10, quantity: -2 }],
        total: -20,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );
    await assertFails(
      setDoc(doc(cust1Db, "orders", "ord-big"), {
        customerId: "cust1",
        items: [{ productId: "p1", name: "Product 1", price: 10, quantity: 51 }],
        total: 510,
        status: "pending",
        paymentStatus: "unpaid",
      })
    );
  });

  test("auditLogs are admin-only, non-spoofable, and strictly immutable", async () => {
    const cust1Db = testEnv.authenticatedContext("cust1").firestore();
    const adminDb = testEnv.authenticatedContext("admin1").firestore();

    await assertFails(
      setDoc(doc(cust1Db, "auditLogs", "log-c"), {
        actorUid: "cust1",
        action: "fake.admin",
      })
    );
    await assertFails(
      setDoc(doc(adminDb, "auditLogs", "log-spoof"), {
        actorUid: "other-admin",
        action: "service.delete",
      })
    );
    await assertSucceeds(
      setDoc(doc(adminDb, "auditLogs", "log-1"), {
        actorUid: "admin1",
        action: "service.create",
        summary: "Created service",
      })
    );
    await assertSucceeds(getDoc(doc(adminDb, "auditLogs", "log-1")));
    await assertFails(getDoc(doc(cust1Db, "auditLogs", "log-1")));
    await assertFails(
      updateDoc(doc(adminDb, "auditLogs", "log-1"), { action: "tampered" })
    );
    await assertFails(deleteDoc(doc(adminDb, "auditLogs", "log-1")));
  });
});
