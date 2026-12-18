import fs from "fs";
import path from "path";

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), "utf8");

describe("Firestore & Storage Security Rules Invariants", () => {
  const firestoreRules = read("firestore.rules");
  const storageRules = read("storage.rules");

  test("firestore.rules enforces default deny and role-based helpers", () => {
    expect(firestoreRules).toContain("match /{document=**}");
    expect(firestoreRules).toContain("allow read, write: if false;");
    expect(firestoreRules).toContain("request.resource.data.role == 'customer'");
    expect(firestoreRules).toContain("request.resource.data.role == resource.data.role");
    expect(firestoreRules).toContain("hasOnly(['fullName', 'phone', 'updatedAt'])");
  });

  test("firestore.rules enforces multi-slot booking & lock transaction consistency", () => {
    expect(firestoreRules).toContain("function allBookingSlotsValid(bookingId, d)");
    expect(firestoreRules).toContain("n * 30 >= d['service'].durationMin");
    expect(firestoreRules).toContain("slotMatchesBooking(d.slotIds[1], bookingId, d)");
    expect(firestoreRules).toContain("slotMatchesBooking(d.slotIds[5], bookingId, d)");
    expect(firestoreRules).toContain("slotId in getAfter(/databases/$(database)/documents/bookings/$(request.resource.data.bookingId)).data.slotIds");
    expect(firestoreRules).toContain("hasOnly(['status', 'updatedAt'])");
    expect(firestoreRules).toContain("allow update: if false;");
  });

  test("firestore.rules locks orders, auditLogs, and callbackRequests", () => {
    expect(firestoreRules).toContain("function validNewOrder()");
    expect(firestoreRules).toContain("request.resource.data.paymentStatus == 'unpaid'");
    expect(firestoreRules).toContain("d.total == (");
    expect(firestoreRules).toContain("function servicePriceMatches(");
    expect(firestoreRules).toContain("match /auditLogs/{logId}");
    expect(firestoreRules).toContain("allow update, delete: if false;");
  });

  test("storage.rules enforces owner/admin access with firestore.exists(), size limit, content type, and default deny", () => {
    expect(storageRules).toContain("firestore.exists(/databases/(default)/documents/users/$(request.auth.uid))");
    expect(storageRules).toContain("firestore.exists(/databases/(default)/documents/orders/$(orderId))");
    expect(storageRules).toContain("request.resource.size < 5 * 1024 * 1024");
    expect(storageRules).toContain("image/.*");
    expect(storageRules).toContain("application/pdf");
    expect(storageRules).toContain("customerId == request.auth.uid");
    expect(storageRules).toContain("match /{allPaths=**}");
    expect(storageRules).toContain("allow read, write: if false;");
  });
});

describe("Environment & Secrets Hygiene", () => {
  test("firebase.js reads from REACT_APP_FIREBASE_* env vars with no hardcoded keys", () => {
    const fb = read("src/firebase.js");
    expect(fb).toContain("process.env.REACT_APP_FIREBASE_API_KEY");
    expect(fb).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
    expect(fb).not.toContain("PRIVATE KEY");
  });

  test(".gitignore ignores .env files and .env.example contains placeholders only", () => {
    const gitignore = read(".gitignore");
    expect(gitignore).toContain(".env");
    const envExample = read(".env.example");
    expect(envExample).toContain("REACT_APP_FIREBASE_API_KEY=your_firebase_api_key");
    expect(envExample).not.toMatch(/AIza[0-9A-Za-z_-]{20,}/);
  });

  test("firestore.indexes.json includes bookingSlots composite index", () => {
    const indexes = JSON.parse(read("firestore.indexes.json"));
    expect(indexes.indexes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          collectionGroup: "bookingSlots",
          fields: expect.arrayContaining([
            expect.objectContaining({ fieldPath: "barberKey" }),
            expect.objectContaining({ fieldPath: "date" }),
          ]),
        }),
      ])
    );
  });
});
