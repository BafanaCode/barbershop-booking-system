// src/utils/pdfReceipt.js
// PDF receipts. Callers must pass a record that has been read back from Firestore.
import { jsPDF } from "jspdf";
import { SHOP_INFO } from "./shopData";
import { formatZAR, parseAmount } from "./currency";
import { formatDateLong } from "./bookingUtils";

const INK = [21, 20, 15];
const BRONZE = [169, 133, 67];
const MUTED = [106, 100, 87];

function header(doc, title) {
  doc.setFillColor(...INK);
  doc.rect(0, 0, 210, 36, "F");
  doc.setTextColor(207, 174, 103);
  doc.setFont("times", "bold");
  doc.setFontSize(24);
  doc.text("BarberZ", 18, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(243, 238, 226);
  doc.text(title.toUpperCase(), 18, 28);
  const lines = [SHOP_INFO.shortAddress];
  if (SHOP_INFO.phone) lines.push(`Tel: ${SHOP_INFO.phone}`);
  if (SHOP_INFO.email) lines.push(SHOP_INFO.email);
  lines.forEach((l, i) => doc.text(l, 192, 16 + i * 6, { align: "right" }));
}

function row(doc, label, value, y) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(label, 18, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...INK);
  doc.text(String(value ?? "-"), 70, y);
}

function totalBar(doc, label, amount, y) {
  doc.setFillColor(244, 240, 231);
  doc.rect(18, y, 174, 14, "F");
  doc.setDrawColor(...BRONZE);
  doc.line(18, y, 192, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...INK);
  doc.text(label, 24, y + 9);
  doc.text(formatZAR(amount, { forceDecimals: true }), 186, y + 9, { align: "right" });
}

function footer(doc, y, extra) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Issued ${new Date().toLocaleString("en-ZA")}. ${extra}`, 18, y);
}

export function generateAppointmentReceiptPdf(booking) {
  if (!booking || !booking.id) throw new Error("A saved booking record is required.");
  const doc = new jsPDF();
  header(doc, "Appointment confirmation");

  let y = 54;
  const rows = [
    ["Reference", booking.id],
    ["Customer", booking.customerName || booking.userName || booking.userEmail],
    ["Email", booking.userEmail],
    ["Service", booking.service?.name || booking.serviceName],
    ["Duration", booking.service?.duration],
    ["Barber", booking.barber?.name || booking.barberName],
    ["Date", formatDateLong(booking.date)],
    ["Time", booking.time],
    ["Status", String(booking.status || "pending").replace(/^./, (c) => c.toUpperCase())],
  ];
  rows.forEach(([l, v]) => {
    row(doc, l, v, y);
    y += 8.5;
  });
  y += 6;
  totalBar(doc, "Service price", parseAmount(booking.service?.price), y);
  footer(doc, y + 26, "Payment is made at the shop. Please arrive a few minutes early.");
  doc.save(`BarberZ_Appointment_${booking.id}.pdf`);
}

export function generateOrderReceiptPdf(order) {
  if (!order || !order.id) throw new Error("A saved order record is required.");
  const doc = new jsPDF();
  header(doc, "Shop order receipt");

  const created = order.createdAt?.toDate
    ? order.createdAt.toDate()
    : order.createdAt?.seconds
    ? new Date(order.createdAt.seconds * 1000)
    : new Date(order.orderDate || Date.now());

  let y = 54;
  row(doc, "Order", order.orderNumber || order.id, y); y += 8.5;
  row(doc, "Customer", order.customerName || order.customerEmail, y); y += 8.5;
  row(doc, "Date", created.toLocaleString("en-ZA"), y); y += 14;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text("ITEM", 18, y);
  doc.text("QTY", 124, y, { align: "right" });
  doc.text("UNIT", 158, y, { align: "right" });
  doc.text("TOTAL", 192, y, { align: "right" });
  doc.setDrawColor(221, 214, 197);
  doc.line(18, y + 2.5, 192, y + 2.5);
  y += 9;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  (Array.isArray(order.items) ? order.items : []).forEach((item) => {
    const qty = Number(item.quantity) || 1;
    const price = parseAmount(item.price);
    doc.text(String(item.name || "Product").slice(0, 46), 18, y);
    doc.text(String(qty), 124, y, { align: "right" });
    doc.text(formatZAR(price, { forceDecimals: true }), 158, y, { align: "right" });
    doc.text(formatZAR(qty * price, { forceDecimals: true }), 192, y, { align: "right" });
    y += 7.5;
  });
  y += 6;
  totalBar(doc, "Order total", parseAmount(order.total), y);
  footer(doc, y + 26, "Payment and collection are arranged with the shop.");
  doc.save(`BarberZ_Order_${order.orderNumber || order.id}.pdf`);
}
