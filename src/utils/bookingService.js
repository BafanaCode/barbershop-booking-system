// src/utils/bookingService.js
// All booking writes go through here so every screen enforces the same rules.
//
// Double-booking protection: a booking occupies one lock document per 30-minute cell,
// bookingSlots/{barberKey}__{date}__{HHMM}. Locks and the booking are written in ONE
// Firestore transaction, and firestore.rules refuse to overwrite an existing lock, so
// two overlapping bookings cannot both succeed even if the client-side check is bypassed.
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { parseAmount } from "./currency";
import { parseDurationMinutes, parseTimeToMinutes, slotIdsFor } from "./bookingUtils";

export class SlotTakenError extends Error {
  constructor() {
    super("SLOT_TAKEN");
    this.name = "SlotTakenError";
  }
}

/** Set of lock ids already taken for a barber on a date. */
export async function fetchLockedCells(barberKey, date) {
  const snap = await getDocs(
    query(collection(db, "bookingSlots"), where("barberKey", "==", barberKey), where("date", "==", date))
  );
  return new Set(snap.docs.map((d) => d.id));
}

export async function createBooking({ profile, service, barber, date, time }) {
  const user = auth?.currentUser;
  if (!user || !db) throw new Error("NOT_SIGNED_IN");

  const barberKey = barber.key || barber.uid || barber.id;
  const durationMin = service.durationMin || parseDurationMinutes(service.duration);
  const ids = slotIdsFor(barberKey, date, time, durationMin);
  if (!ids.length) throw new Error("INVALID_TIME");

  const bookingRef = doc(collection(db, "bookings"));
  const customerName = profile?.fullName || user.displayName || user.email;
  const payload = {
    userId: user.uid,
    userEmail: user.email,
    customerName,
    customerPhone: profile?.phone || "",
    service: {
      id: service.id || "",
      name: service.name,
      price: parseAmount(service.price),
      duration: service.duration,
      durationMin,
    },
    barber: { id: barberKey, uid: barber.uid || null, name: barber.name, specialty: barber.specialty || "" },
    barberUid: barber.uid || null,
    barberKey,
    date,
    time,
    startMinutes: parseTimeToMinutes(time),
    slotIds: ids,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await runTransaction(db, async (tx) => {
    const slotRefs = ids.map((id) => doc(db, "bookingSlots", id));
    const existing = await Promise.all(slotRefs.map((r) => tx.get(r)));
    if (existing.some((s) => s.exists())) throw new SlotTakenError();
    slotRefs.forEach((ref) =>
      tx.set(ref, {
        barberKey,
        date,
        bookingId: bookingRef.id,
        userId: user.uid,
        createdAt: serverTimestamp(),
      })
    );
    tx.set(bookingRef, payload);
  });

  // Re-read the saved record so receipts and confirmations use persisted data only.
  const saved = await getDoc(bookingRef);
  return { id: saved.id, ...saved.data() };
}

/** Release every lock a booking holds. Missing locks (legacy bookings) are ignored. */
async function releaseLocks(booking) {
  const barberKey = booking.barberKey || booking.barber?.id || booking.barber?.name;
  const ids =
    booking.slotIds?.length
      ? booking.slotIds
      : slotIdsFor(
          barberKey,
          booking.date,
          booking.time,
          booking.service?.durationMin || parseDurationMinutes(booking.service?.duration)
        );
  if (!ids.length) return;
  const batch = writeBatch(db);
  ids.forEach((id) => batch.delete(doc(db, "bookingSlots", id)));
  try {
    await batch.commit();
  } catch (e) {
    // Legacy bookings never had locks; deleting a non-existent doc is harmless but a
    // permission error here must not block the status change itself.
    console.warn("Slot release skipped:", e?.code || e);
  }
}

/** Update status. Customers may only cancel (enforced by rules); barbers/admins any step. */
export async function setBookingStatus(booking, status) {
  await writeBatch(db)
    .update(doc(db, "bookings", booking.id), { status, updatedAt: serverTimestamp() })
    .commit();
  if (status === "cancelled") await releaseLocks(booking);
}

export const cancelBooking = (booking) => setBookingStatus(booking, "cancelled");

export function isUpcoming(booking, today) {
  return String(booking.date || "") >= today && ["pending", "confirmed"].includes(booking.status);
}


/**
 * Atomically reassign a booking to a different barber, moving slot locks in one transaction.
 */
export async function reassignBookingBarber(booking, newBarber) {
  if (!db || !booking?.id || !newBarber) throw new Error("INVALID_REASSIGN");

  const newBarberKey = newBarber.key || newBarber.uid || newBarber.id;
  const durationMin =
    booking.service?.durationMin || parseDurationMinutes(booking.service?.duration);
  const newIds = slotIdsFor(newBarberKey, booking.date, booking.time, durationMin);

  const oldBarberKey = booking.barberKey || booking.barber?.id || booking.barber?.name;
  const oldIds = booking.slotIds?.length
    ? booking.slotIds
    : slotIdsFor(oldBarberKey, booking.date, booking.time, durationMin);

  const bookingRef = doc(db, "bookings", booking.id);

  await runTransaction(db, async (tx) => {
    const newSlotRefs = newIds.map((id) => doc(db, "bookingSlots", id));
    const newSnaps = await Promise.all(newSlotRefs.map((r) => tx.get(r)));
    const conflict = newSnaps.some(
      (s) => s.exists() && s.data()?.bookingId !== booking.id
    );
    if (conflict) throw new SlotTakenError();

    oldIds.forEach((id) => {
      if (!newIds.includes(id)) {
        tx.delete(doc(db, "bookingSlots", id));
      }
    });

    newSlotRefs.forEach((ref) =>
      tx.set(ref, {
        barberKey: newBarberKey,
        date: booking.date,
        bookingId: booking.id,
        userId: booking.userId,
        createdAt: serverTimestamp(),
      })
    );

    tx.update(bookingRef, {
      barber: {
        id: newBarberKey,
        uid: newBarber.uid || null,
        name: newBarber.name,
        specialty: newBarber.specialty || "",
      },
      barberUid: newBarber.uid || null,
      barberKey: newBarberKey,
      slotIds: newIds,
      updatedAt: serverTimestamp(),
    });
  });

  const updated = await getDoc(bookingRef);
  return { id: updated.id, ...updated.data() };
}
