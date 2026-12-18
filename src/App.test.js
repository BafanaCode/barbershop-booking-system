import { formatZAR, parseAmount, sumAmounts } from "./utils/currency";
import {
  cellId,
  formatDateLong,
  formatLocalDateISO,
  isStartBlocked,
  normalizeKey,
  parseDurationMinutes,
  parseTimeToMinutes,
  slotIdsFor,
} from "./utils/bookingUtils";
import { mergeServices, mapReview } from "./hooks/useCatalog";
import { SHOP_INFO, TIME_SLOTS } from "./utils/shopData";
import { generateAppointmentReceiptPdf, generateOrderReceiptPdf } from "./utils/pdfReceipt";
import {
  buildAnalyticsCsv,
  buildBarberBreakdown,
  buildCustomerAnalytics,
  buildRevenueSeries,
  buildServiceBreakdown,
  buildStatusDistribution,
  computeBusinessMetrics,
  getDateRangeBounds,
  toSADateISO,
} from "./utils/analytics";
import { friendlyAuthError, homeForRole } from "./utils/auth";
import { getInitialTheme, THEME_STORAGE_KEY } from "./context/ThemeContext";
import { DRAFT_PRODUCTS, DRAFT_SERVICES } from "./constants/marketCatalogDrafts";

const mockSave = jest.fn();
jest.mock("jspdf", () => ({
  jsPDF: function MockJsPDF() {
    this.setFillColor = jest.fn();
    this.rect = jest.fn();
    this.setTextColor = jest.fn();
    this.setFont = jest.fn();
    this.setFontSize = jest.fn();
    this.text = jest.fn();
    this.setDrawColor = jest.fn();
    this.line = jest.fn();
    this.save = mockSave;
  },
}));

describe("ZAR Currency Formatting", () => {
  test("parses legacy dollar, rand strings, and numbers cleanly", () => {
    expect(parseAmount("$30")).toBe(30);
    expect(parseAmount("R35")).toBe(35);
    expect(parseAmount("R1,250.50")).toBe(1250.5);
    expect(parseAmount(120)).toBe(120);
    expect(parseAmount(null)).toBe(0);
  });

  test("formats amounts in South African Rand without dollar signs", () => {
    expect(formatZAR(150)).toBe("R150");
    expect(formatZAR(1000)).toBe("R1,000");
    expect(formatZAR("$30")).toBe("R30");
    expect(formatZAR(1250.5)).toBe("R1,250.50");
    expect(sumAmounts([{ p: "$30" }, { p: "R70" }], (x) => x.p)).toBe(100);
  });
});

describe("Booking Slot Cells & Overlap Protection", () => {
  test("builds 30-minute cell lock ids for multi-cell durations", () => {
    expect(normalizeKey("Mike Johnson")).toBe("mike-johnson");
    expect(cellId("mike", "2026-12-20", 600)).toBe("mike__2026-12-20__1000");
    const ids = slotIdsFor("mike", "2026-12-20", "10:00 AM", 90);
    expect(ids).toEqual([
      "mike__2026-12-20__1000",
      "mike__2026-12-20__1030",
      "mike__2026-12-20__1100",
    ]);
  });

  test("detects blocked overlapping start times", () => {
    const locked = new Set(slotIdsFor("mike", "2026-12-20", "10:00 AM", 90));
    expect(isStartBlocked("10:00 AM", 30, locked, "mike", "2026-12-20")).toBe(true);
    expect(isStartBlocked("11:00 AM", 30, locked, "mike", "2026-12-20")).toBe(true);
    expect(isStartBlocked("12:00 PM", 30, locked, "mike", "2026-12-20")).toBe(false);
  });

  test("parses times, durations, and dates", () => {
    expect(parseTimeToMinutes("9:00 AM")).toBe(540);
    expect(parseTimeToMinutes("1:00 PM")).toBe(780);
    expect(parseDurationMinutes("45 min")).toBe(45);
    expect(formatLocalDateISO(new Date(2026, 11, 5))).toBe("2026-12-05");
    expect(formatDateLong("2026-12-05")).toContain("2026");
  });
});

describe("Catalog Merging, Draft Visibility & Market Proposals", () => {
  test("hides inactive and archived services from public catalogue", () => {
    const merged = mergeServices([
      { id: "s1", name: "Classic Cut", price: "$25", duration: "30 min", active: true },
      { id: "s2", name: "Skin Fade", price: 220, duration: "45 min", active: false },
      { id: "s3", name: "Old Trim", price: 50, duration: "20 min", archived: true },
    ]);
    expect(merged.some((s) => s.name === "Skin Fade")).toBe(false);
    expect(merged.some((s) => s.name === "Old Trim")).toBe(false);
    expect(merged.find((s) => s.name === "Classic Cut").price).toBe(25);
  });

  test("draft proposals contain valid ZAR prices and sources", () => {
    expect(DRAFT_SERVICES.length).toBeGreaterThanOrEqual(6);
    expect(DRAFT_PRODUCTS.length).toBeGreaterThanOrEqual(5);
    DRAFT_SERVICES.forEach((s) => {
      expect(s.proposedPrice).toBeGreaterThan(0);
      expect(s.sourceUrl).toMatch(/^https:\/\//);
    });
    DRAFT_PRODUCTS.forEach((p) => {
      expect(p.proposedPrice).toBeGreaterThan(0);
      expect(p.sourceUrl).toMatch(/^https:\/\//);
    });
  });

  test("maps Firestore review fields cleanly", () => {
    const r = mapReview({
      id: "r1",
      rating: 4,
      reviewText: "Clean fade",
      customerName: "Bafana",
      barberName: "Mike",
      serviceName: "Classic Cut",
    });
    expect(r.text).toBe("Clean fade");
    expect(r.rating).toBe(4);
    expect(TIME_SLOTS).toHaveLength(9);
    expect(SHOP_INFO.lat).toBeCloseTo(-28.73226, 4);
  });
});

describe("Analytics & Financial Integrity", () => {
  const sampleBookings = [
    { id: "b1", userId: "u1", date: "2026-12-10", status: "completed", service: { name: "Classic Cut", price: 150 }, barber: { name: "Mike" } },
    { id: "b2", userId: "u1", date: "2026-12-12", status: "confirmed", service: { name: "Skin Fade", price: 220 }, barber: { name: "Alex" } },
    { id: "b3", userId: "u2", date: "2026-12-12", status: "cancelled", service: { name: "Hot Shave", price: 160 }, barber: { name: "Mike" } },
    { id: "b4", userId: "u3", date: "2026-10-01", status: "completed", service: { name: "Classic Cut", price: 150 }, barber: { name: "Mike" } },
  ];
  const sampleOrders = [
    { id: "o1", total: 149, orderDate: "2026-12-11", status: "completed", paymentStatus: "paid" },
    { id: "o2", total: 200, orderDate: "2026-12-12", status: "pending", paymentStatus: "unpaid" },
    { id: "o3", total: 500, orderDate: "2026-12-12", status: "cancelled", paymentStatus: "unpaid" },
  ];

  test("computes date range bounds and excludes cancelled/pending from completed value", () => {
    const range = getDateRangeBounds("custom", "2026-12-01", "2026-12-18");
    const m = computeBusinessMetrics({
      bookings: sampleBookings,
      orders: sampleOrders,
      customers: [{ id: "u1" }, { id: "u2" }],
      barbers: [{ id: "bar1", active: true }, { id: "bar2", active: false }],
      range,
      todayISO: "2026-12-18",
    });

    expect(m.totalAppointments).toBe(3);
    expect(m.completedAppointments).toBe(1);
    expect(m.cancelledAppointments).toBe(1);
    expect(m.completedServiceValue).toBe(150);
    expect(m.bookedAppointmentValue).toBe(220);
    expect(m.orderValue).toBe(349);
    expect(m.collectedRevenue).toBe(149);
    expect(m.activeBarbers).toBe(1);
  });

  test("builds series, breakdowns, customer analytics, and matching CSV", () => {
    const range = { start: "2026-12-01", end: "2026-12-18", label: "Dec 2026" };
    const series = buildRevenueSeries(sampleBookings, sampleOrders, range, "daily");
    expect(series.length).toBe(3);
    expect(buildServiceBreakdown(sampleBookings, range)[0].name).toBe("Classic Cut");
    expect(buildBarberBreakdown(sampleBookings, range).length).toBe(2);
    expect(buildStatusDistribution(sampleBookings, range).length).toBe(3);

    const custStats = buildCustomerAnalytics(
      [{ id: "u1", memberSince: "2026-12-02" }],
      sampleBookings,
      range
    );
    expect(custStats.returningCustomers).toBe(1);

    const metrics = computeBusinessMetrics({
      bookings: sampleBookings,
      orders: sampleOrders,
      customers: [],
      barbers: [],
      range,
    });
    const csv = buildAnalyticsCsv({ metrics, series, rangeLabel: range.label });
    expect(csv).toContain("Completed Service Value (ZAR)");
    expect(csv).toContain("150.00");
    expect(toSADateISO("2026-12-18")).toBe("2026-12-18");
  });
});

describe("Auth Helpers & Dark Mode Persistence", () => {
  test("maps roles to protected destinations and formats auth errors", () => {
    expect(homeForRole("customer")).toBe("/home");
    expect(homeForRole("barber")).toBe("/barber");
    expect(homeForRole("admin")).toBe("/admin");
    expect(homeForRole(null)).toBe("/login");
    expect(friendlyAuthError({ code: "auth/wrong-password" })).toContain("incorrect");
  });

  test("persists and restores dark mode preference", () => {
    document.documentElement.removeAttribute("data-theme");
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(getInitialTheme()).toBe("dark");
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    expect(getInitialTheme()).toBe("light");
    localStorage.removeItem(THEME_STORAGE_KEY);
  });
});

describe("PDF Receipt Generation", () => {
  beforeEach(() => {
    mockSave.mockClear();
  });

  test("requires saved records and outputs PDF files", () => {
    expect(() => generateAppointmentReceiptPdf(null)).toThrow();
    expect(() => generateOrderReceiptPdf({})).toThrow();

    generateAppointmentReceiptPdf({
      id: "bk-101",
      customerName: "John Smith",
      userEmail: "john@example.com",
      service: { name: "Classic Cut", price: 35, duration: "30 min" },
      barber: { name: "Mike" },
      date: "2026-12-20",
      time: "10:00 AM",
      status: "confirmed",
    });
    expect(mockSave).toHaveBeenCalledWith("BarberZ_Appointment_bk-101.pdf");

    generateOrderReceiptPdf({
      id: "ord-202",
      orderNumber: "BZ-202",
      customerName: "John Smith",
      items: [{ name: "Beard Oil", quantity: 2, price: 120 }],
      total: 240,
    });
    expect(mockSave).toHaveBeenCalledWith("BarberZ_Order_BZ-202.pdf");
  });
});
