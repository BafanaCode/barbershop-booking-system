// src/utils/bookingUtils.js
// Slot maths. Availability is enforced with one lock document per 30-minute cell
// (bookingSlots/{barber}__{date}__{HHMM}) created inside a Firestore transaction
// together with the booking. Security rules forbid overwriting an existing lock, so
// two overlapping bookings can never both be saved.

export const CELL_MINUTES = 30;

export function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function minutesToLabel(total) {
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function parseDurationMinutes(durationStr) {
  if (typeof durationStr === "number" && Number.isFinite(durationStr)) return durationStr;
  const match = String(durationStr || "").match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 30;
}

export function doIntervalsOverlap(startA, durationA, startB, durationB) {
  if (startA == null || startB == null) return false;
  const endA = startA + Math.max(1, durationA);
  const endB = startB + Math.max(1, durationB);
  return startA < endB && startB < endA;
}

/** Start minutes of every 30 minute cell that a booking occupies. */
export function cellStarts(startMinutes, durationMinutes) {
  const cells = Math.max(1, Math.ceil(durationMinutes / CELL_MINUTES));
  return Array.from({ length: cells }, (_, i) => startMinutes + i * CELL_MINUTES);
}

export function cellId(barberKey, date, startMinutes) {
  const hh = String(Math.floor(startMinutes / 60)).padStart(2, "0");
  const mm = String(startMinutes % 60).padStart(2, "0");
  return `${normalizeKey(barberKey)}__${date}__${hh}${mm}`;
}

/** All lock document ids that a booking occupies. */
export function slotIdsFor(barberKey, date, timeLabel, durationMinutes) {
  const start = parseTimeToMinutes(timeLabel);
  if (start == null) return [];
  return cellStarts(start, durationMinutes).map((c) => cellId(barberKey, date, c));
}

/** Is a start time blocked, given the Set of already-locked cell ids? */
export function isStartBlocked(timeLabel, durationMinutes, lockedIds, barberKey, date) {
  return slotIdsFor(barberKey, date, timeLabel, durationMinutes).some((id) =>
    lockedIds.has(id)
  );
}

export function formatLocalDateISO(dateObj = new Date()) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateLong(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).split("-").map(Number);
  if (!y || !m || !d) return String(iso);
  return new Date(y, m - 1, d).toLocaleDateString("en-ZA", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
