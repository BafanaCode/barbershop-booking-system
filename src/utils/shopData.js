// src/utils/shopData.js
// Business constants. Only values that appear in the original project are kept here.
// Anything unverified (phone, opening hours) is read from environment variables so the
// owner can supply real values without code changes.

export const SHOP_INFO = {
  name: "BarberZ",
  lat: -28.73226,
  lng: 24.76232,
  address:
    "Lawson Street, Labram, Sol Plaatje Local Municipality, Frances Baard District, Northern Cape, 8301, South Africa",
  shortAddress: "Lawson Street, Labram, Kimberley, 8301",
  phone: process.env.REACT_APP_SHOP_PHONE || null,
  email: process.env.REACT_APP_SHOP_EMAIL || null,
  openingHours: process.env.REACT_APP_SHOP_HOURS || null,
};

// Online booking start times (from the original booking system).
export const TIME_SLOTS = [
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
];

// Services that exist in the original application code. Firestore `services` is the
// primary source; these only fill in names missing from Firestore, and are used as a
// fallback when Firestore cannot be reached.
export const FALLBACK_SERVICES = [
  { name: "Classic Cut", price: 35, duration: "30 min" },
  { name: "Beard Trim", price: 20, duration: "20 min" },
  { name: "Hot Shave", price: 40, duration: "45 min" },
  { name: "Hair Wash", price: 15, duration: "15 min" },
  { name: "Styling", price: 25, duration: "25 min" },
  { name: "Full Package", price: 80, duration: "90 min" },
  { name: "Mustache Trim", price: 18, duration: "15 min" },
  { name: "Eyebrow Trim", price: 12, duration: "10 min" },
  { name: "Dye", price: 55, duration: "40 min" },
];

export const BOOKING_STATUSES = {
  pending: { label: "Pending", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "info" },
  completed: { label: "Completed", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "muted" },
};
