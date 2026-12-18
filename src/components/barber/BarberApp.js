// src/components/barber/BarberApp.js
import React, { useEffect, useMemo, useState } from "react";
import {
  collection,
  getDocs,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import {
  Calendar,
  CalendarDays,
  Check,
  History,
  Scissors,
  User,
} from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { setBookingStatus } from "../../utils/bookingService";
import {
  formatDateLong,
  formatLocalDateISO,
  minutesToLabel,
  parseDurationMinutes,
  parseTimeToMinutes,
} from "../../utils/bookingUtils";
import { formatZAR, sumAmounts } from "../../utils/currency";
import DashboardShell from "../DashboardShell";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Initials,
  PageHeader,
  Spinner,
  Stars,
  StatusBadge,
} from "../ui";

const NAV_ITEMS = [
  { id: "today", label: "Today", icon: Calendar },
  { id: "upcoming", label: "Upcoming", icon: CalendarDays },
  { id: "history", label: "History", icon: History },
  { id: "profile", label: "Profile", icon: User },
];

function endTimeLabel(timeStr, durationStr) {
  const start = parseTimeToMinutes(timeStr);
  if (start == null) return "";
  const dur = parseDurationMinutes(durationStr);
  return minutesToLabel(start + dur);
}

function sortByDateTimeAsc(a, b) {
  const dc = String(a.date || "").localeCompare(String(b.date || ""));
  if (dc !== 0) return dc;
  return (parseTimeToMinutes(a.time) || 0) - (parseTimeToMinutes(b.time) || 0);
}

export default function BarberApp() {
  const { user, profile } = useAuth();
  const [section, setSection] = useState("today");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [barberProfile, setBarberProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [toCancel, setToCancel] = useState(null);
  const [busyId, setBusyId] = useState("");

  const [historyFilter, setHistoryFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    document.title = "Barber Portal | BarberZ";
  }, []);

  useEffect(() => {
    if (!isFirebaseAvailable || !db || !user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "bookings"),
      where("barberUid", "==", user.uid)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setBookings(list);
        setLoading(false);
      },
      (err) => {
        console.error("Barber bookings snapshot error:", err);
        setError("Could not load your assigned appointments.");
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!isFirebaseAvailable || !db || !user) {
      setProfileLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const snap = await getDocs(
          query(collection(db, "barbers"), where("uid", "==", user.uid))
        );
        if (alive) {
          setBarberProfile(
            snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() }
          );
        }
      } catch (err) {
        console.error("Barber profile error:", err);
      } finally {
        if (alive) setProfileLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user]);

  const updateStatus = async (booking, nextStatus) => {
    setBusyId(booking.id);
    setError("");
    setNotice("");
    try {
      await setBookingStatus(booking, nextStatus);
      setNotice(`Appointment marked as ${nextStatus}.`);
      setToCancel(null);
    } catch (err) {
      console.error("Status update error:", err);
      setError("Could not update appointment status.");
    } finally {
      setBusyId("");
    }
  };

  const today = formatLocalDateISO();

  const todayList = useMemo(
    () =>
      bookings
        .filter((b) => b.date === today)
        .sort(sortByDateTimeAsc),
    [bookings, today]
  );

  const remainingToday = todayList.filter(
    (b) => b.status === "pending" || b.status === "confirmed"
  ).length;

  const upcomingGroups = useMemo(() => {
    const active = bookings
      .filter(
        (b) =>
          String(b.date || "") > today &&
          (b.status === "pending" || b.status === "confirmed")
      )
      .sort(sortByDateTimeAsc);

    const groups = new Map();
    active.forEach((b) => {
      if (!groups.has(b.date)) groups.set(b.date, []);
      groups.get(b.date).push(b);
    });
    return Array.from(groups.entries());
  }, [bookings, today]);

  const historyList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => b.status === "completed" || b.status === "cancelled")
      .filter((b) =>
        historyFilter === "all" ? true : b.status === historyFilter
      )
      .filter((b) => {
        if (!q) return true;
        const cust = (b.customerName || b.userName || b.userEmail || "").toLowerCase();
        const svc = (b.service?.name || b.serviceName || "").toLowerCase();
        return cust.includes(q) || svc.includes(q);
      })
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }, [bookings, historyFilter, search]);

  const completedValue = useMemo(
    () =>
      sumAmounts(
        historyList.filter((b) => b.status === "completed"),
        (b) => b.service?.price
      ),
    [historyList]
  );

  const renderActions = (b) => (
    <div className="list-row__actions">
      {b.status === "pending" && (
        <Button
          variant="primary"
          size="sm"
          loading={busyId === b.id}
          onClick={() => updateStatus(b, "confirmed")}
        >
          Confirm
        </Button>
      )}
      {(b.status === "pending" || b.status === "confirmed") && (
        <>
          <Button
            variant="dark"
            size="sm"
            icon={Check}
            loading={busyId === b.id}
            onClick={() => updateStatus(b, "completed")}
          >
            Complete
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={busyId === b.id}
            onClick={() => setToCancel(b)}
          >
            Cancel
          </Button>
        </>
      )}
    </div>
  );

  const renderRow = (b) => {
    const customer = b.customerName || b.userName || b.userEmail || "Customer";
    const contact = [b.customerPhone, b.userEmail].filter(Boolean).join(" • ");
    const end = endTimeLabel(b.time, b.service?.duration);
    return (
      <div key={b.id} className="list-row">
        <div className="list-row__main">
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <strong>
              {b.time}
              {end ? ` – ${end}` : ""}
            </strong>
            <span>{customer}</span>
            <StatusBadge status={b.status} />
          </div>
          <div className="cell-sub" style={{ marginTop: 3 }}>
            {b.service?.name || b.serviceName} ({b.service?.duration || "30 min"})
            {contact ? ` • ${contact}` : ""}
          </div>
        </div>
        {renderActions(b)}
      </div>
    );
  };

  return (
    <DashboardShell
      roleLabel="Barber"
      items={NAV_ITEMS}
      active={section}
      onSelect={setSection}
    >
      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      {section === "today" && (
        <div className="stack">
          <PageHeader
            title="Today's Schedule"
            subtitle={formatDateLong(today)}
          />

          <div className="metrics" style={{ maxWidth: 420 }}>
            <div className="metric">
              <span>Appointments today</span>
              <strong>{todayList.length}</strong>
            </div>
            <div className="metric">
              <span>Remaining today</span>
              <strong>{remainingToday}</strong>
            </div>
          </div>

          <div className="card">
            <div className="card__head">
              <h2>Chair schedule</h2>
            </div>
            {loading ? (
              <Spinner label="Loading schedule" />
            ) : todayList.length === 0 ? (
              <EmptyState
                icon={Scissors}
                title="No appointments scheduled for today"
                children="New bookings assigned to your account will appear here. Older bookings without a linked barber UID may need to be linked by the administrator."
              />
            ) : (
              <div>{todayList.map(renderRow)}</div>
            )}
          </div>
        </div>
      )}

      {section === "upcoming" && (
        <div className="stack">
          <PageHeader
            title="Upcoming Appointments"
            subtitle="Future confirmed and pending bookings assigned to you."
          />

          {loading ? (
            <Spinner label="Loading upcoming appointments" />
          ) : upcomingGroups.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={CalendarDays}
                title="No upcoming appointments"
                children="Future bookings assigned to your account will appear here."
              />
            </div>
          ) : (
            upcomingGroups.map(([dateKey, items]) => (
              <div key={dateKey} className="card">
                <div className="card__head">
                  <h2>{formatDateLong(dateKey)}</h2>
                  <span className="cell-sub">{items.length} scheduled</span>
                </div>
                <div>{items.map(renderRow)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {section === "history" && (
        <div className="stack">
          <PageHeader
            title="Appointment History"
            subtitle="Completed and cancelled visits."
          />

          <div className="metrics" style={{ maxWidth: 260 }}>
            <div className="metric">
              <span>Completed value</span>
              <strong>{formatZAR(completedValue)}</strong>
              <small>From filtered completed visits</small>
            </div>
          </div>

          <div className="card">
            <div className="toolbar">
              <input
                type="search"
                className="input grow"
                placeholder="Search customer or service..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search history"
              />
              <div className="seg" role="group" aria-label="Status filter">
                {["all", "completed", "cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={historyFilter === st}
                    onClick={() => setHistoryFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <Spinner label="Loading history" />
            ) : historyList.length === 0 ? (
              <EmptyState
                icon={History}
                title="No matching history"
                children="Completed and cancelled appointments appear here."
              />
            ) : (
              <div className="table-wrap">
                <table className="data stack">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th className="num">Value</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyList.map((b) => (
                      <tr key={b.id}>
                        <td data-label="Date">
                          <div className="cell-main">{formatDateLong(b.date)}</div>
                          <div className="cell-sub">{b.time}</div>
                        </td>
                        <td data-label="Customer">
                          {b.customerName || b.userName || b.userEmail || "Customer"}
                        </td>
                        <td data-label="Service">
                          {b.service?.name || b.serviceName}
                        </td>
                        <td data-label="Value" className="num">
                          {formatZAR(b.service?.price)}
                        </td>
                        <td data-label="Status">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {section === "profile" && (
        <div className="stack">
          <PageHeader
            title="Barber Profile"
            subtitle="Your linked shop profile."
          />
          <div className="card" style={{ maxWidth: 560 }}>
            {profileLoading ? (
              <Spinner label="Loading profile" />
            ) : !barberProfile ? (
              <EmptyState
                icon={User}
                title="Barber profile not linked"
                children="This account is not yet linked to a barber record in Firestore. Ask the administrator to link your Firebase UID on your barber profile."
              />
            ) : (
              <div className="card__body stack">
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <Initials name={barberProfile.name} size={60} />
                  <div>
                    <h3>{barberProfile.name}</h3>
                    <p className="cell-sub">{barberProfile.specialty || "Barber"}</p>
                    {barberProfile.rating != null && (
                      <Stars value={barberProfile.rating} />
                    )}
                  </div>
                </div>
                <dl className="kv">
                  <dt>Email</dt>
                  <dd>{barberProfile.email || user?.email}</dd>
                  <dt>Experience</dt>
                  <dd>{barberProfile.experience || "—"}</dd>
                  <dt>Account name</dt>
                  <dd>{profile?.fullName || user?.displayName || "—"}</dd>
                </dl>
              </div>
            )}
          </div>
        </div>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel appointment"
          message={`Cancel ${toCancel.customerName || "this customer"}'s ${toCancel.service?.name || "appointment"} on ${formatDateLong(toCancel.date)} at ${toCancel.time}?`}
          confirmLabel="Cancel appointment"
          danger
          busy={busyId === toCancel.id}
          onConfirm={() => updateStatus(toCancel, "cancelled")}
          onCancel={() => setToCancel(null)}
        />
      )}
    </DashboardShell>
  );
}
