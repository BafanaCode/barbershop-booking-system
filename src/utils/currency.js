// src/utils/currency.js
// Single source of truth for money handling. All amounts are South African Rand (ZAR).
// Stored legacy values such as "$30", "R35" or 120 are all reduced to their numeric amount.

const zarFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  currencyDisplay: "narrowSymbol",
});

/** Convert "R1,250.50", "$30", "30", 30 to a number. Returns 0 when unparseable. */
export function parseAmount(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (value == null) return 0;
  const cleaned = String(value).replace(/[^0-9.,-]/g, "").replace(/,/g, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Format as ZAR with a "R" prefix, comma thousands separators and a dot decimal:
 * R150, R1,000, R1,250.50. Whole amounts have no decimals.
 */
export function formatZAR(value, { forceDecimals = false } = {}) {
  const amount = parseAmount(value);
  const hasCents = Math.round(amount * 100) % 100 !== 0;
  const digits = forceDecimals || hasCents ? 2 : 0;
  const parts = new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).formatToParts(Math.abs(amount));

  let integer = "";
  let fraction = "";
  parts.forEach((p) => {
    if (p.type === "integer") integer += p.value;
    if (p.type === "fraction") fraction = p.value;
  });
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${amount < 0 ? "-" : ""}R${grouped}${fraction ? `.${fraction}` : ""}`;
}

export const zarIntl = zarFormatter;

/** Sum a list of items by a price accessor, returning a number. */
export function sumAmounts(list, accessor = (x) => x) {
  return list.reduce((sum, item) => sum + parseAmount(accessor(item)), 0);
}
