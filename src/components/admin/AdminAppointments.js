// src/components/admin/AdminAppointments.js
import React, { useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { Calendar, FileDown, UserCheck } from "lucide-react";
import { db } from "../../firebase";
import { formatDateLong } from "../../utils/bookingUtils";
import { formatZAR } from "../../utils/currency";
import { generateAppointmentReceiptPdf } from "../../utils/pdfReceipt";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  StatusBadge,
} from "../ui";

export default function AdminAppointments({
  bookings,
  barbers,
  onUpdateStatus,
  onReassignBarber,
  busyId,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [barberFilter, setBarberFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [sortDir, setSortDir] = useState("desc");
  const [confirmAction, setConfirmAction] = useState(null);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [selectedBarberId, setSelectedBarberId] = useState("");
  const [error, setError] = useState("");

  const barberNames = useMemo(() => {
    const names = new Set(barbers.map((b) => b.name).filter(Boolean));
    bookings.forEach((b) => {
      if (b.barber?.name) names.add(b.barber.name);
    });
    return Array.from(names).sort();
  }, [barbers, bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings
      .filter((b) => (statusFilter === "all" ? true : b.status === statusFilter))
      .filter((b) =>
        barberFilter === "all" ? true : b.barber?.name === barberFilter
      )
      .filter((b) => (!dateFilter ? true : b.date === dateFilter))
      .filter((b) => {
        if (!q) return true;
        const cust = (b.customerName || b.userName || b.userEmail || "").toLowerCase();
        const barb = (b.barber?.name || "").toLowerCase();
        const svc = (b.service?.name || b.serviceName || "").toLowerCase();
        return cust.includes(q) || barb.includes(q) || svc.includes(q);
      })
      .sort((a, b) => {
        const cmp = String(a.date || "").localeCompare(String(b.date || ""));
        return sortDir === "desc" ? -cmp : cmp;
      });
  }, [bookings, statusFilter, barberFilter, dateFilter, search, sortDir]);

  const handleReceipt = async (booking) => {
    setError("");
    try {
      const snap = await getDoc(doc(db, "bookings", booking.id));
      const saved = snap.exists() ? { id: snap.id, ...snap.data() } : booking;
      generateAppointmentReceiptPdf(saved);
    } catch (err) {
      console.error("Receipt error:", err);
      setError("Could not generate PDF receipt.");
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Appointments"
        subtitle={`${filtered.length} of ${bookings.length} appointments shown.`}
      />

      <Alert tone="error">{error}</Alert>

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            className="input grow"
            placeholder="Search customer, barber, or service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search appointments"
          />

          <select
            className="select"
            value={barberFilter}
            onChange={(e) => setBarberFilter(e.target.value)}
            aria-label="Filter by barber"
          >
            <option value="all">All barbers</option>
            {barberNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <input
            type="date"
            className="input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
          />

          <select
            className="select"
            value={sortDir}
            onChange={(e) => setSortDir(e.target.value)}
            aria-label="Sort order"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>

        <div className="toolbar">
          <div className="seg" role="group" aria-label="Filter by status">
            {["all", "pending", "confirmed", "completed", "cancelled"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              )
            )}
          </div>
          {dateFilter && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDateFilter("")}
            >
              Clear date
            </Button>
          )}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No matching appointments"
            children="Adjust your search or filters to see appointments."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Date &amp; time</th>
                  <th>Customer</th>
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
                    <td data-label="Customer">
                      <div className="cell-main">
                        {b.customerName || b.userName || "Customer"}
                      </div>
                      <div className="cell-sub">{b.userEmail}</div>
                    </td>
                    <td data-label="Service">
                      {b.service?.name || b.serviceName}
                    </td>
                    <td data-label="Barber">
                      {b.barber?.name || "Unassigned"}
                    </td>
                    <td data-label="Price" className="num">
                      {formatZAR(b.service?.price)}
                    </td>
                    <td data-label="Status">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="actions">
                      {b.status === "pending" && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={busyId === b.id}
                          onClick={() => onUpdateStatus(b, "confirmed")}
                        >
                          Confirm
                        </Button>
                      )}
                      {(b.status === "pending" || b.status === "confirmed") && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={UserCheck}
                            disabled={busyId === b.id}
                            onClick={() => {
                              setReassignTarget(b);
                              setSelectedBarberId(b.barber?.id || barbers[0]?.id || "");
                            }}
                          >
                            Reassign
                          </Button>
                          <Button
                            variant="dark"
                            size="sm"
                            disabled={busyId === b.id}
                            onClick={() =>
                              setConfirmAction({
                                booking: b,
                                status: "completed",
                                title: "Complete appointment",
                                message: `Mark ${b.customerName || "this customer"}'s appointment as completed?`,
                                danger: false,
                              })
                            }
                          >
                            Complete
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={busyId === b.id}
                            onClick={() =>
                              setConfirmAction({
                                booking: b,
                                status: "cancelled",
                                title: "Cancel appointment",
                                message: `Cancel ${b.customerName || "this customer"}'s appointment on ${formatDateLong(b.date)} at ${b.time}?`,
                                danger: true,
                              })
                            }
                          >
                            Cancel
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={FileDown}
                        onClick={() => handleReceipt(b)}
                        aria-label="Download PDF receipt"
                      >
                        PDF
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {confirmAction && (
        <ConfirmDialog
          title={confirmAction.title}
          message={confirmAction.message}
          confirmLabel={
            confirmAction.status === "completed"
              ? "Mark completed"
              : "Cancel appointment"
          }
          danger={confirmAction.danger}
          busy={busyId === confirmAction.booking.id}
          onConfirm={async () => {
            await onUpdateStatus(confirmAction.booking, confirmAction.status);
            setConfirmAction(null);
          }}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {reassignTarget && (
        <Modal
          title="Reassign barber"
          onClose={() => setReassignTarget(null)}
        >
          <p className="cell-sub" style={{ marginBottom: 14 }}>
            Move {reassignTarget.customerName || "this customer"}&apos;s{" "}
            {reassignTarget.service?.name} on {formatDateLong(reassignTarget.date)}{" "}
            at {reassignTarget.time} to another barber. Slot availability is
            checked atomically.
          </p>
          <Field label="Select barber" id="reassign-barber">
            <select
              id="reassign-barber"
              className="select"
              value={selectedBarberId}
              onChange={(e) => setSelectedBarberId(e.target.value)}
            >
              {barbers
                .filter((b) => b.active !== false)
                .map((b) => (
                  <option key={b.id} value={b.key || b.uid || b.id}>
                    {b.name} {b.specialty ? `(${b.specialty})` : ""}
                  </option>
                ))}
            </select>
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button
              variant="ghost"
              onClick={() => setReassignTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={busyId === reassignTarget.id}
              onClick={async () => {
                const chosen = barbers.find(
                  (b) => (b.key || b.uid || b.id) === selectedBarberId
                );
                if (!chosen) return;
                const ok = await onReassignBarber(reassignTarget, chosen);
                if (ok) setReassignTarget(null);
              }}
            >
              Save reassignment
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
