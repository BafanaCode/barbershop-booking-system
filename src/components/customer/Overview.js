// src/components/customer/Overview.js
import React, { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Calendar, MapPin, PhoneCall, ShoppingBag } from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { isUpcoming } from "../../utils/bookingService";
import { formatDateLong, formatLocalDateISO } from "../../utils/bookingUtils";
import { formatZAR } from "../../utils/currency";
import {
  Alert,
  Button,
  EmptyState,
  PageHeader,
  Spinner,
  StatusBadge,
} from "../ui";

export default function Overview({ onNavigate, onOpenLocator }) {
  const { user, profile } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseAvailable || !db || !user) {
      setLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, "bookings"), where("userId", "==", user.uid))
        );
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
        if (alive) setBookings(list);
      } catch (err) {
        console.error("Failed to load overview bookings:", err);
        if (alive) setError("Could not load your appointments.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const today = formatLocalDateISO();
  const upcoming = bookings
    .filter((b) => isUpcoming(b, today))
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const nextAppt = upcoming[0] || null;
  const firstName =
    (profile?.fullName || user?.displayName || "there").split(/\s+/)[0];

  const dateObj = nextAppt?.date ? new Date(`${nextAppt.date}T00:00:00`) : null;

  return (
    <div className="stack">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        subtitle="Manage your upcoming chair time, receipts, and shop orders."
        actions={
          <Button
            variant="primary"
            icon={Calendar}
            onClick={() => onNavigate("book")}
          >
            Book appointment
          </Button>
        }
      />

      <Alert tone="error">{error}</Alert>

      {loading ? (
        <Spinner label="Loading your schedule" />
      ) : nextAppt ? (
        <section className="next" aria-label="Next upcoming appointment">
          <div className="next__date">
            <strong>{dateObj ? dateObj.getDate() : "--"}</strong>
            <span>
              {dateObj
                ? dateObj.toLocaleString("en-ZA", { month: "short" })
                : ""}
            </span>
          </div>
          <div>
            <h2>{nextAppt.service?.name || "Appointment"}</h2>
            <p>
              {formatDateLong(nextAppt.date)} at {nextAppt.time} with{" "}
              {nextAppt.barber?.name || "Barber"}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <StatusBadge status={nextAppt.status} />
            <Button
              variant="light"
              size="sm"
              onClick={() => onNavigate("appointments")}
            >
              Manage
            </Button>
          </div>
        </section>
      ) : (
        <div className="card">
          <EmptyState
            icon={Calendar}
            title="No upcoming appointments"
            children="Reserve your next cut, shave, or beard trim in under a minute."
            action={
              <Button variant="primary" onClick={() => onNavigate("book")}>
                Book an appointment
              </Button>
            }
          />
        </div>
      )}

      <div className="grid-main">
        <div className="card">
          <div className="card__head">
            <h2>Recent appointments</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("appointments")}
            >
              View all
            </Button>
          </div>
          {bookings.length === 0 ? (
            <EmptyState
              title="No appointment history"
              children="Your scheduled and past visits will appear here."
            />
          ) : (
            <div>
              {bookings.slice(0, 5).map((b) => (
                <div key={b.id} className="list-row">
                  <div className="list-row__main">
                    <div className="cell-main">
                      {b.service?.name || b.serviceName}
                    </div>
                    <div className="cell-sub">
                      {formatDateLong(b.date)} at {b.time} •{" "}
                      {b.barber?.name || "Barber"} •{" "}
                      {formatZAR(b.service?.price)}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Quick actions</h2>
          </div>
          <div className="card__body stack" style={{ gap: 10 }}>
            <Button
              variant="dark"
              block
              icon={Calendar}
              onClick={() => onNavigate("book")}
            >
              Book appointment
            </Button>
            <Button
              variant="ghost"
              block
              icon={ShoppingBag}
              onClick={() => onNavigate("shop")}
            >
              Browse grooming shop
            </Button>
            <Button
              variant="ghost"
              block
              icon={MapPin}
              onClick={onOpenLocator}
            >
              Find shop location
            </Button>
            <Button
              variant="ghost"
              block
              icon={PhoneCall}
              onClick={() => onNavigate("callback")}
            >
              Request a callback
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
