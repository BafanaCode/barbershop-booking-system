// src/components/customer/MyAppointments.js
import React, { useCallback, useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { Calendar, FileDown } from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { cancelBooking, isUpcoming } from "../../utils/bookingService";
import { formatDateLong, formatLocalDateISO } from "../../utils/bookingUtils";
import { formatZAR } from "../../utils/currency";
import { generateAppointmentReceiptPdf } from "../../utils/pdfReceipt";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../ui";

export default function MyAppointments({ onBook }) {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [view, setView] = useState("upcoming");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!isFirebaseAvailable || !db || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const snap = await getDocs(
        query(collection(db, "bookings"), where("userId", "==", user.uid))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      setBookings(list);
    } catch (err) {
      console.error("Failed to fetch appointments:", err);
      setError("Could not load your appointments.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    if (!toCancel) return;
    setBusy(true);
    setError("");
    try {
      await cancelBooking(toCancel);
      setBookings((prev) =>
        prev.map((b) =>
          b.id === toCancel.id ? { ...b, status: "cancelled" } : b
        )
      );
      setNotice("Appointment cancelled.");
      setToCancel(null);
    } catch (err) {
      console.error("Cancel error:", err);
      setError("Could not cancel this appointment.");
    } finally {
      setBusy(false);
    }
  };

  const handleReceipt = async (booking) => {
    setError("");
    try {
      const snap = await getDoc(doc(db, "bookings", booking.id));
      const saved = snap.exists() ? { id: snap.id, ...snap.data() } : booking;
      generateAppointmentReceiptPdf(saved);
    } catch (err) {
      console.error("PDF error:", err);
      setError("Could not generate PDF receipt.");
    }
  };

  const today = formatLocalDateISO();
  const filtered = bookings.filter((b) =>
    view === "upcoming" ? isUpcoming(b, today) : !isUpcoming(b, today)
  );

  return (
    <div className="stack">
      <PageHeader
        title="My appointments"
        subtitle="View upcoming visits, download PDF receipts, or cancel."
        actions={
          <Button variant="primary" icon={Calendar} onClick={onBook}>
            Book appointment
          </Button>
        }
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="card">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Appointment filter">
            <button
              type="button"
              aria-pressed={view === "upcoming"}
              onClick={() => setView("upcoming")}
            >
              Upcoming
            </button>
            <button
              type="button"
              aria-pressed={view === "past"}
              onClick={() => setView("past")}
            >
              Past &amp; cancelled
            </button>
          </div>
        </div>

        {loading ? (
          <Spinner label="Loading appointments" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title={
              view === "upcoming"
                ? "No upcoming appointments"
                : "No past appointments"
            }
            children={
              view === "upcoming"
                ? "Schedule your next appointment whenever you are ready."
                : "Completed and cancelled appointments appear here."
            }
            action={
              view === "upcoming" && (
                <Button variant="primary" onClick={onBook}>
                  Book appointment
                </Button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Date &amp; time</th>
                  <th>Service</th>
                  <th>Barber</th>
                  <th className="num">Price</th>
                  <th>Status</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b.id}>
                    <td data-label="Date & time">
                      <div className="cell-main">{formatDateLong(b.date)}</div>
                      <div className="cell-sub">{b.time}</div>
                    </td>
                    <td data-label="Service">
                      <div className="cell-main">
                        {b.service?.name || b.serviceName}
                      </div>
                      <div className="cell-sub">{b.service?.duration}</div>
                    </td>
                    <td data-label="Barber">{b.barber?.name || "Barber"}</td>
                    <td data-label="Price" className="num">
                      {formatZAR(b.service?.price)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={FileDown}
                        onClick={() => handleReceipt(b)}
                      >
                        PDF
                      </Button>
                      {(b.status === "pending" || b.status === "confirmed") && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setToCancel(b)}
                        >
                          Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toCancel && (
        <ConfirmDialog
          title="Cancel appointment"
          message={`Cancel your ${toCancel.service?.name || "appointment"} on ${formatDateLong(toCancel.date)} at ${toCancel.time}?`}
          confirmLabel="Cancel appointment"
          danger
          busy={busy}
          onConfirm={handleCancel}
          onCancel={() => setToCancel(null)}
        />
      )}
    </div>
  );
}
