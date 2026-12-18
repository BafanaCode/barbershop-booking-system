// src/components/customer/Booking.js
import React, { useEffect, useState } from "react";
import { Calendar, CheckCircle2, FileDown } from "lucide-react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { useBarbers, useServices } from "../../hooks/useCatalog";
import {
  createBooking,
  fetchLockedCells,
  SlotTakenError,
} from "../../utils/bookingService";
import {
  formatDateLong,
  formatLocalDateISO,
  isStartBlocked,
} from "../../utils/bookingUtils";
import { formatZAR } from "../../utils/currency";
import { generateAppointmentReceiptPdf } from "../../utils/pdfReceipt";
import { TIME_SLOTS } from "../../utils/shopData";
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Icon,
  PageHeader,
  Spinner,
} from "../ui";

export default function Booking({ initialService = null, onBooked }) {
  const { profile } = useAuth();
  const { services, loading: svcLoading } = useServices();
  const { barbers, loading: barbersLoading } = useBarbers();

  const todayISO = formatLocalDateISO();
  const [selectedService, setSelectedService] = useState(initialService);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [date, setDate] = useState(todayISO);
  const [time, setTime] = useState("");
  const [lockedIds, setLockedIds] = useState(new Set());
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  useEffect(() => {
    if (initialService) {
      setSelectedService(initialService);
      setTime("");
    }
  }, [initialService]);

  useEffect(() => {
    if (!selectedBarber || !date) {
      setLockedIds(new Set());
      return;
    }
    let alive = true;
    (async () => {
      setLoadingSlots(true);
      try {
        const key = selectedBarber.key || selectedBarber.uid || selectedBarber.id;
        const locked = await fetchLockedCells(key, date);
        if (alive) setLockedIds(locked);
      } catch (err) {
        console.error("Failed to check availability:", err);
      } finally {
        if (alive) setLoadingSlots(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedBarber, date]);

  const handleConfirm = async () => {
    setError("");
    if (!selectedService || !selectedBarber || !date || !time) {
      setError("Select a service, barber, date, and time before confirming.");
      return;
    }
    if (date < todayISO) {
      setError("Choose today or a future date.");
      return;
    }

    setBusy(true);
    try {
      const saved = await createBooking({
        profile,
        service: selectedService,
        barber: selectedBarber,
        date,
        time,
      });
      setConfirmed(saved);
      const key = selectedBarber.key || selectedBarber.uid || selectedBarber.id;
      const refreshed = await fetchLockedCells(key, date);
      setLockedIds(refreshed);
      setTime("");
      if (onBooked) onBooked(saved);
    } catch (err) {
      if (err instanceof SlotTakenError || err?.message === "SLOT_TAKEN") {
        setError(
          "That barber was just booked for this time slot. Please choose another available time."
        );
        const key = selectedBarber.key || selectedBarber.uid || selectedBarber.id;
        fetchLockedCells(key, date).then(setLockedIds).catch(() => {});
      } else {
        console.error("Booking error:", err);
        setError("Could not save your appointment. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!confirmed?.id) return;
    try {
      const snap = await getDoc(doc(db, "bookings", confirmed.id));
      const record = snap.exists() ? { id: snap.id, ...snap.data() } : confirmed;
      generateAppointmentReceiptPdf(record);
    } catch (err) {
      console.error("PDF error:", err);
      setError("Could not generate receipt.");
    }
  };

  if (svcLoading || barbersLoading) {
    return <Spinner label="Loading booking options" />;
  }

  return (
    <div className="stack">
      <PageHeader
        title="Book an appointment"
        subtitle="Choose a service, your preferred barber, and an open time slot."
      />

      <Alert tone="error">{error}</Alert>

      {confirmed && (
        <div className="card">
          <div className="card__body" style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <Icon as={CheckCircle2} size={22} style={{ color: "var(--ok)", marginTop: 2 }} />
              <div>
                <h3>Appointment requested</h3>
                <p className="muted">
                  {confirmed.service?.name} with {confirmed.barber?.name} on{" "}
                  {formatDateLong(confirmed.date)} at {confirmed.time}.
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Button variant="primary" icon={FileDown} onClick={handleDownloadPdf}>
                Download PDF receipt
              </Button>
              <Button variant="ghost" onClick={() => setConfirmed(null)}>
                Book another
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="book">
        <div className="book__steps">
          <section className="step">
            <div className="step__head">
              <span className="step__num">1</span>
              <h2>Select a service</h2>
            </div>
            <div className="step__body">
              <div className="options">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    className="option"
                    aria-pressed={selectedService?.id === svc.id}
                    onClick={() => {
                      setSelectedService(svc);
                      setTime("");
                    }}
                  >
                    <strong>{svc.name}</strong>
                    <span>
                      {formatZAR(svc.price)} • {svc.duration}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="step">
            <div className="step__head">
              <span className="step__num">2</span>
              <h2>Select a barber</h2>
            </div>
            <div className="step__body">
              {barbers.length === 0 ? (
                <EmptyState
                  title="No barbers available"
                  children="Barber profiles have not been published yet."
                />
              ) : (
                <div className="options">
                  {barbers.map((barber) => (
                    <button
                      key={barber.id}
                      type="button"
                      className="option"
                      aria-pressed={selectedBarber?.id === barber.id}
                      onClick={() => {
                        setSelectedBarber(barber);
                        setTime("");
                      }}
                    >
                      <strong>{barber.name}</strong>
                      <span>
                        {barber.specialty || "Barber"}
                        {barber.experience ? ` • ${barber.experience}` : ""}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="step">
            <div className="step__head">
              <span className="step__num">3</span>
              <h2>Pick date &amp; time</h2>
            </div>
            <div className="step__body stack">
              <Field label="Appointment date" id="booking-date">
                <input
                  id="booking-date"
                  type="date"
                  className="input"
                  min={todayISO}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setTime("");
                  }}
                />
              </Field>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                    Available start times
                  </span>
                  {loadingSlots && (
                    <span className="cell-sub">Checking availability...</span>
                  )}
                </div>

                {!selectedBarber || !date ? (
                  <p className="cell-sub">
                    Select a barber and date to view open slots.
                  </p>
                ) : (
                  <div className="slots">
                    {TIME_SLOTS.map((slot) => {
                      const dur = selectedService?.durationMin || 30;
                      const bKey =
                        selectedBarber.key ||
                        selectedBarber.uid ||
                        selectedBarber.id;
                      const blocked = isStartBlocked(
                        slot,
                        dur,
                        lockedIds,
                        bKey,
                        date
                      );
                      return (
                        <button
                          key={slot}
                          type="button"
                          className="slot"
                          disabled={blocked || busy}
                          aria-pressed={time === slot}
                          onClick={() => setTime(slot)}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className="card summary">
          <div className="card__head">
            <h2>Summary</h2>
            <Icon as={Calendar} size={18} />
          </div>
          <div className="card__body">
            <dl className="kv">
              <dt>Service</dt>
              <dd>{selectedService ? selectedService.name : "Not selected"}</dd>
              <dt>Duration</dt>
              <dd>{selectedService ? selectedService.duration : "—"}</dd>
              <dt>Barber</dt>
              <dd>{selectedBarber ? selectedBarber.name : "Not selected"}</dd>
              <dt>Date</dt>
              <dd>{date ? formatDateLong(date) : "Not selected"}</dd>
              <dt>Time</dt>
              <dd>{time || "Not selected"}</dd>
            </dl>
          </div>
          <div className="summary__total">
            <span>Total</span>
            <strong>
              {selectedService ? formatZAR(selectedService.price) : formatZAR(0)}
            </strong>
          </div>
          <div className="card__body" style={{ paddingTop: 0 }}>
            <Button
              variant="primary"
              block
              loading={busy}
              disabled={!selectedService || !selectedBarber || !date || !time}
              onClick={handleConfirm}
            >
              Confirm appointment
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
