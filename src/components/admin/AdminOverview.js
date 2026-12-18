// src/components/admin/AdminOverview.js
import React from "react";
import { Calendar, Check } from "lucide-react";
import { formatDateLong, formatLocalDateISO } from "../../utils/bookingUtils";
import { formatZAR, sumAmounts } from "../../utils/currency";
import { Button, EmptyState, PageHeader, StatusBadge } from "../ui";

export default function AdminOverview({
  bookings,
  customers,
  barbers,
  onConfirmBooking,
  busyId,
  onNavigate,
}) {
  const today = formatLocalDateISO();
  const monthPrefix = today.slice(0, 7);

  const todayCount = bookings.filter(
    (b) => b.date === today && b.status !== "cancelled"
  ).length;

  const upcomingCount = bookings.filter(
    (b) =>
      String(b.date || "") >= today &&
      (b.status === "pending" || b.status === "confirmed")
  ).length;

  const completedThisMonth = bookings.filter(
    (b) => b.status === "completed" && String(b.date || "").startsWith(monthPrefix)
  );

  const revenueThisMonth = sumAmounts(
    completedThisMonth,
    (b) => b.service?.price
  );

  const pendingList = bookings
    .filter((b) => b.status === "pending")
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

  const latest = [...bookings]
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .slice(0, 8);

  return (
    <div className="stack">
      <PageHeader
        title="Business Overview"
        subtitle="Live operational metrics from Firestore. Revenue counts completed appointments only."
        actions={
          <Button variant="ghost" onClick={() => onNavigate("appointments")}>
            Manage appointments
          </Button>
        }
      />

      <div className="metrics">
        <div className="metric">
          <span>Today</span>
          <strong>{todayCount}</strong>
          <small>Active appointments</small>
        </div>
        <div className="metric">
          <span>Upcoming</span>
          <strong>{upcomingCount}</strong>
          <small>Pending &amp; confirmed</small>
        </div>
        <div className="metric">
          <span>Completed (month)</span>
          <strong>{completedThisMonth.length}</strong>
          <small>{monthPrefix}</small>
        </div>
        <div className="metric">
          <span>Revenue (month)</span>
          <strong>{formatZAR(revenueThisMonth)}</strong>
          <small>Completed visits only</small>
        </div>
        <div className="metric">
          <span>Customers</span>
          <strong>{customers.length}</strong>
        </div>
        <div className="metric">
          <span>Barbers</span>
          <strong>{barbers.length}</strong>
        </div>
      </div>

      <div className="grid-main">
        <div className="card">
          <div className="card__head">
            <h2>Needs attention ({pendingList.length})</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("appointments")}
            >
              All bookings
            </Button>
          </div>
          {pendingList.length === 0 ? (
            <EmptyState
              icon={Check}
              title="All caught up"
              children="There are no pending appointments awaiting confirmation."
            />
          ) : (
            <div>
              {pendingList.slice(0, 8).map((b) => (
                <div key={b.id} className="list-row">
                  <div className="list-row__main">
                    <div className="cell-main">
                      {b.customerName || b.userName || b.userEmail || "Customer"} •{" "}
                      {b.service?.name || b.serviceName}
                    </div>
                    <div className="cell-sub">
                      {formatDateLong(b.date)} at {b.time} • Barber:{" "}
                      {b.barber?.name || "Unassigned"} •{" "}
                      {formatZAR(b.service?.price)}
                    </div>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={busyId === b.id}
                    onClick={() => onConfirmBooking(b)}
                  >
                    Confirm
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Latest appointments</h2>
          </div>
          {latest.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No appointments recorded"
              children="Customer bookings will appear here."
            />
          ) : (
            <div>
              {latest.map((b) => (
                <div key={b.id} className="list-row">
                  <div className="list-row__main">
                    <div className="cell-main">
                      {b.customerName || b.userName || b.userEmail || "Customer"}
                    </div>
                    <div className="cell-sub">
                      {formatDateLong(b.date)} • {b.service?.name} (
                      {formatZAR(b.service?.price)})
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
