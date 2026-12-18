// src/utils/analytics.js
// Pure analytics & financial aggregation utilities using South Africa (UTC+2) dates.
import { parseAmount, sumAmounts } from "./currency";
import { formatLocalDateISO } from "./bookingUtils";

/** Format a Date or Firestore Timestamp into YYYY-MM-DD in Africa/Johannesburg (UTC+2). */
export function toSADateISO(input) {
  if (!input) return "";
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const dt = input?.toDate
    ? input.toDate()
    : input?.seconds
    ? new Date(input.seconds * 1000)
    : new Date(input);
  if (Number.isNaN(dt.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(dt);

  const map = {};
  parts.forEach((p) => {
    map[p.type] = p.value;
  });
  return `${map.year}-${map.month}-${map.day}`;
}

export function getDateRangeBounds(preset, customStart = "", customEnd = "", now = new Date()) {
  const todayISO = toSADateISO(now) || formatLocalDateISO(now);
  const [y, m, d] = todayISO.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));

  const shiftDays = (days) => {
    const copy = new Date(base.getTime());
    copy.setUTCDate(copy.getUTCDate() + days);
    return copy.toISOString().slice(0, 10);
  };

  switch (preset) {
    case "7d":
      return { start: shiftDays(-6), end: todayISO, label: "Last 7 days" };
    case "30d":
      return { start: shiftDays(-29), end: todayISO, label: "Last 30 days" };
    case "90d":
      return { start: shiftDays(-89), end: todayISO, label: "Last 90 days" };
    case "year":
      return { start: `${y}-01-01`, end: todayISO, label: `Year ${y}` };
    case "custom":
      return {
        start: customStart || shiftDays(-29),
        end: customEnd || todayISO,
        label: `${customStart || "..."} to ${customEnd || todayISO}`,
      };
    default:
      return { start: shiftDays(-29), end: todayISO, label: "Last 30 days" };
  }
}

export function inRange(dateISO, start, end) {
  if (!dateISO) return false;
  if (start && dateISO < start) return false;
  if (end && dateISO > end) return false;
  return true;
}

function weekBucket(dateISO) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const diff = (day === 0 ? -6 : 1) - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

export function computeBusinessMetrics({
  bookings = [],
  orders = [],
  customers = [],
  barbers = [],
  range,
  todayISO = toSADateISO(new Date()),
}) {
  const scopedBookings = range
    ? bookings.filter((b) => inRange(toSADateISO(b.date), range.start, range.end))
    : bookings;

  const scopedOrders = range
    ? orders.filter((o) =>
        inRange(toSADateISO(o.createdAt || o.orderDate), range.start, range.end)
      )
    : orders;

  const completedBookings = scopedBookings.filter((b) => b.status === "completed");
  const activeBooked = scopedBookings.filter(
    (b) => b.status === "pending" || b.status === "confirmed"
  );
  const cancelledBookings = scopedBookings.filter((b) => b.status === "cancelled");

  const validOrders = scopedOrders.filter((o) => o.status !== "cancelled");
  const paidOrders = validOrders.filter((o) => o.paymentStatus === "paid");
  const paidBookings = completedBookings.filter((b) => b.paymentStatus === "paid");

  const completedServiceValue = sumAmounts(completedBookings, (b) => b.service?.price);
  const bookedAppointmentValue = sumAmounts(activeBooked, (b) => b.service?.price);
  const orderValue = sumAmounts(validOrders, (o) => o.total);
  const collectedRevenue =
    sumAmounts(paidOrders, (o) => o.total) +
    sumAmounts(paidBookings, (b) => b.service?.price);

  return {
    totalAppointments: scopedBookings.length,
    todayAppointments: bookings.filter(
      (b) => toSADateISO(b.date) === todayISO && b.status !== "cancelled"
    ).length,
    upcomingAppointments: bookings.filter(
      (b) =>
        toSADateISO(b.date) >= todayISO &&
        (b.status === "pending" || b.status === "confirmed")
    ).length,
    completedAppointments: completedBookings.length,
    cancelledAppointments: cancelledBookings.length,
    registeredCustomers: customers.length,
    activeBarbers: barbers.filter((b) => b.active !== false).length,
    totalOrders: validOrders.length,
    completedServiceValue,
    bookedAppointmentValue,
    orderValue,
    collectedRevenue,
    hasRecordedPayments: paidOrders.length + paidBookings.length > 0,
  };
}

export function buildRevenueSeries(bookings = [], orders = [], range, granularity = "daily") {
  const bucketKey = (iso) => {
    if (!iso) return "";
    if (granularity === "monthly") return iso.slice(0, 7);
    if (granularity === "weekly") return weekBucket(iso);
    return iso;
  };

  const buckets = new Map();
  const ensure = (key) => {
    if (!buckets.has(key)) {
      buckets.set(key, {
        period: key,
        completedServiceValue: 0,
        orderValue: 0,
        appointments: 0,
        cancelled: 0,
      });
    }
    return buckets.get(key);
  };

  bookings.forEach((b) => {
    const iso = toSADateISO(b.date);
    if (range && !inRange(iso, range.start, range.end)) return;
    const row = ensure(bucketKey(iso));
    row.appointments += 1;
    if (b.status === "completed") {
      row.completedServiceValue += parseAmount(b.service?.price);
    } else if (b.status === "cancelled") {
      row.cancelled += 1;
    }
  });

  orders.forEach((o) => {
    if (o.status === "cancelled") return;
    const iso = toSADateISO(o.createdAt || o.orderDate);
    if (range && !inRange(iso, range.start, range.end)) return;
    const row = ensure(bucketKey(iso));
    row.orderValue += parseAmount(o.total);
  });

  return Array.from(buckets.values()).sort((a, b) =>
    a.period.localeCompare(b.period)
  );
}

export function buildServiceBreakdown(bookings = [], range) {
  const map = new Map();
  bookings.forEach((b) => {
    const iso = toSADateISO(b.date);
    if (range && !inRange(iso, range.start, range.end)) return;
    const name = b.service?.name || b.serviceName || "Unknown";
    if (!map.has(name)) {
      map.set(name, { name, count: 0, completedValue: 0 });
    }
    const entry = map.get(name);
    if (b.status !== "cancelled") entry.count += 1;
    if (b.status === "completed") {
      entry.completedValue += parseAmount(b.service?.price);
    }
  });
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function buildBarberBreakdown(bookings = [], range) {
  const map = new Map();
  bookings.forEach((b) => {
    const iso = toSADateISO(b.date);
    if (range && !inRange(iso, range.start, range.end)) return;
    const name = b.barber?.name;
    if (!name) return;
    if (!map.has(name)) {
      map.set(name, { name, bookings: 0, completedValue: 0 });
    }
    const entry = map.get(name);
    if (b.status !== "cancelled") entry.bookings += 1;
    if (b.status === "completed") {
      entry.completedValue += parseAmount(b.service?.price);
    }
  });
  return Array.from(map.values()).sort((a, b) => b.bookings - a.bookings);
}

export function buildStatusDistribution(bookings = [], range) {
  const counts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  bookings.forEach((b) => {
    const iso = toSADateISO(b.date);
    if (range && !inRange(iso, range.start, range.end)) return;
    if (counts[b.status] !== undefined) counts[b.status] += 1;
  });
  return Object.entries(counts)
    .map(([status, value]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      status,
      value,
    }))
    .filter((d) => d.value > 0);
}

export function buildCustomerAnalytics(customers = [], bookings = [], range) {
  const bookingCounts = new Map();
  bookings.forEach((b) => {
    const iso = toSADateISO(b.date);
    if (range && !inRange(iso, range.start, range.end)) return;
    if (b.userId && b.status !== "cancelled") {
      bookingCounts.set(b.userId, (bookingCounts.get(b.userId) || 0) + 1);
    }
  });

  let newCustomers = 0;
  let returningCustomers = 0;
  bookingCounts.forEach((count) => {
    if (count > 1) returningCustomers += 1;
    else newCustomers += 1;
  });

  const regByMonth = new Map();
  customers.forEach((c) => {
    const iso = toSADateISO(c.createdAt || c.memberSince);
    if (!iso) return;
    if (range && !inRange(iso, range.start, range.end)) return;
    const month = iso.slice(0, 7);
    regByMonth.set(month, (regByMonth.get(month) || 0) + 1);
  });

  const registrationsSeries = Array.from(regByMonth.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, count]) => ({ month, count }));

  return {
    activeCustomersInRange: bookingCounts.size,
    newCustomers,
    returningCustomers,
    registrationsSeries,
  };
}

export function buildAnalyticsCsv({ metrics, series, rangeLabel }) {
  const lines = [
    ["BarberZ Analytics Report", rangeLabel],
    [],
    ["Metric", "Value"],
    ["Total Appointments", metrics.totalAppointments],
    ["Completed Appointments", metrics.completedAppointments],
    ["Cancelled Appointments", metrics.cancelledAppointments],
    ["Total Orders", metrics.totalOrders],
    ["Completed Service Value (ZAR)", metrics.completedServiceValue.toFixed(2)],
    ["Booked Appointment Value (ZAR)", metrics.bookedAppointmentValue.toFixed(2)],
    ["Shop Order Value (ZAR)", metrics.orderValue.toFixed(2)],
    ["Collected Revenue (ZAR)", metrics.collectedRevenue.toFixed(2)],
    [],
    ["Period", "Appointments", "Cancelled", "Completed Service Value (ZAR)", "Order Value (ZAR)"],
    ...series.map((r) => [
      r.period,
      r.appointments,
      r.cancelled,
      r.completedServiceValue.toFixed(2),
      r.orderValue.toFixed(2),
    ]),
  ];

  return lines
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");
}
