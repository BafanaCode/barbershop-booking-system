// src/components/admin/AdminOperations.js
import React, { useMemo, useState } from "react";
import { deleteDoc, doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { FileDown, History, PhoneCall, ShoppingBag, Star } from "lucide-react";
import { db } from "../../firebase";
import { mapReview } from "../../hooks/useCatalog";
import { recordAuditLog } from "../../utils/auditLog";
import { formatZAR } from "../../utils/currency";
import { generateOrderReceiptPdf } from "../../utils/pdfReceipt";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Stars,
} from "../ui";

/* ---------- Orders ---------- */
export function AdminOrders({ orders, onRefresh }) {
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (!q) return true;
      return (
        (o.orderNumber || "").toLowerCase().includes(q) ||
        (o.customerName || "").toLowerCase().includes(q) ||
        (o.customerEmail || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search]);

  const updateOrderField = async (order, patch, actionSummary) => {
    setBusyId(order.id);
    setError("");
    try {
      await updateDoc(doc(db, "orders", order.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: "order.update",
        targetCollection: "orders",
        targetId: order.id,
        summary: `${order.orderNumber || order.id}: ${actionSummary}`,
      });
      if (onRefresh) await onRefresh();
    } catch {
      setError("Could not update order.");
    } finally {
      setBusyId("");
    }
  };

  const downloadPdf = async (order) => {
    setError("");
    try {
      const snap = await getDoc(doc(db, "orders", order.id));
      const saved = snap.exists() ? { id: snap.id, ...snap.data() } : order;
      generateOrderReceiptPdf(saved);
    } catch {
      setError("Could not generate order PDF receipt.");
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Shop Orders"
        subtitle={`${orders.length} orders recorded.`}
      />
      <Alert tone="error">{error}</Alert>

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            className="input grow"
            placeholder="Search order number or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders found"
            children="Customer shop orders appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th className="num">Total</th>
                  <th>Order status</th>
                  <th>Payment</th>
                  <th className="actions">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td data-label="Order" className="cell-main">
                      {o.orderNumber || o.id}
                    </td>
                    <td data-label="Customer">
                      {o.customerName || o.customerEmail || o.customerId}
                    </td>
                    <td data-label="Items">
                      {Array.isArray(o.items)
                        ? o.items.map((i) => `${i.name} x${i.quantity}`).join(", ")
                        : "—"}
                    </td>
                    <td data-label="Total" className="num">
                      {formatZAR(o.total)}
                    </td>
                    <td data-label="Order status">
                      <select
                        className="select select--sm"
                        aria-label={`Order status for ${o.orderNumber || o.id}`}
                        value={o.status || "pending"}
                        disabled={busyId === o.id}
                        onChange={(e) =>
                          updateOrderField(
                            o,
                            { status: e.target.value },
                            `status -> ${e.target.value}`
                          )
                        }
                      >
                        <option value="pending">Pending</option>
                        <option value="ready">Ready for collection</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td data-label="Payment">
                      <select
                        className="select select--sm"
                        aria-label={`Payment status for ${o.orderNumber || o.id}`}
                        value={o.paymentStatus || "unpaid"}
                        disabled={busyId === o.id}
                        onChange={(e) =>
                          updateOrderField(
                            o,
                            { paymentStatus: e.target.value },
                            `payment -> ${e.target.value}`
                          )
                        }
                      >
                        <option value="unpaid">Unpaid</option>
                        <option value="paid">Paid</option>
                      </select>
                    </td>
                    <td className="actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={FileDown}
                        onClick={() => downloadPdf(o)}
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
    </div>
  );
}

/* ---------- Reviews Moderation ---------- */
export function AdminReviewsView({ reviews, onRefresh }) {
  const [ratingFilter, setRatingFilter] = useState("all");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const mapped = useMemo(() => reviews.map(mapReview), [reviews]);

  const filtered = useMemo(
    () =>
      mapped.filter((r) =>
        ratingFilter === "all" ? true : r.rating === Number(ratingFilter)
      ),
    [mapped, ratingFilter]
  );

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    setError("");
    try {
      await deleteDoc(doc(db, "reviews", toDelete.id));
      await recordAuditLog({
        action: "review.delete",
        targetCollection: "reviews",
        targetId: toDelete.id,
        summary: `Removed review by ${toDelete.name}`,
      });
      setToDelete(null);
      await onRefresh();
    } catch {
      setError("Could not delete review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Customer Reviews"
        subtitle={`${reviews.length} published reviews.`}
      />
      <Alert tone="error">{error}</Alert>

      <div className="card">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Filter by rating">
            {["all", "5", "4", "3", "2", "1"].map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={ratingFilter === r}
                onClick={() => setRatingFilter(r)}
              >
                {r === "all" ? "All" : `${r} ${r === "1" ? "star" : "stars"}`}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No reviews match this filter"
            children="Customer reviews appear here after completed visits."
          />
        ) : (
          <div>
            {filtered.map((rev) => (
              <div key={rev.id} className="list-row">
                <div className="list-row__main">
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 4 }}>
                    <Stars value={rev.rating} />
                    <span className="cell-sub">
                      {rev.name}
                      {rev.service ? ` • ${rev.service}` : ""}
                      {rev.barber ? ` with ${rev.barber}` : ""}
                    </span>
                  </div>
                  <p>{rev.text}</p>
                </div>
                <Button variant="danger" size="sm" onClick={() => setToDelete(rev)}>
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Delete review"
          message={`Permanently delete this review by ${toDelete.name}?`}
          confirmLabel="Delete review"
          danger
          busy={busy}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}

/* ---------- Admin Audit Log ---------- */
export function AdminAuditLogs({ logs = [] }) {
  return (
    <div className="stack">
      <PageHeader
        title="Activity Log"
        subtitle="Immutable record of administrative changes."
      />

      <div className="card">
        {logs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No activity recorded yet"
            children="Administrative updates to bookings, barbers, services, products, orders, and reviews will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Administrator</th>
                  <th>Action</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const dt = log.createdAt?.toDate
                    ? log.createdAt.toDate()
                    : log.createdAt?.seconds
                    ? new Date(log.createdAt.seconds * 1000)
                    : null;
                  return (
                    <tr key={log.id}>
                      <td data-label="Time" className="cell-sub">
                        {dt ? dt.toLocaleString("en-ZA") : "Pending"}
                      </td>
                      <td data-label="Administrator">
                        {log.actorEmail || log.actorUid}
                      </td>
                      <td data-label="Action">
                        <Badge tone="info">{log.action}</Badge>
                      </td>
                      <td data-label="Summary">{log.summary}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


/* ---------- Callback Requests ---------- */
export function AdminCallbacks({ callbacks = [], onRefresh }) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState("");

  const sorted = useMemo(() => {
    return [...callbacks]
      .filter((c) => (statusFilter === "all" ? true : (c.status || "pending") === statusFilter))
      .sort((a, b) => {
        const ta = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.requestDate || 0).getTime();
        const tb = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.requestDate || 0).getTime();
        return tb - ta;
      });
  }, [callbacks, statusFilter]);

  const updateStatus = async (req, nextStatus) => {
    setBusyId(req.id);
    setError("");
    try {
      await updateDoc(doc(db, "callbackRequests", req.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: "callback.update",
        targetCollection: "callbackRequests",
        targetId: req.id,
        summary: `Callback for ${req.name || req.phone} -> ${nextStatus}`,
      });
      if (onRefresh) await onRefresh();
    } catch {
      setError("Could not update callback request status.");
    } finally {
      setBusyId("");
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusyId(toDelete.id);
    setError("");
    try {
      await deleteDoc(doc(db, "callbackRequests", toDelete.id));
      await recordAuditLog({
        action: "callback.delete",
        targetCollection: "callbackRequests",
        targetId: toDelete.id,
        summary: `Deleted callback request from ${toDelete.name || toDelete.phone}`,
      });
      setToDelete(null);
      if (onRefresh) await onRefresh();
    } catch {
      setError("Could not delete callback request.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Callback Requests"
        subtitle={`${callbacks.length} customer callback requests.`}
      />
      <Alert tone="error">{error}</Alert>

      <div className="card">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Filter callback requests">
            {["all", "pending", "contacted", "resolved"].map((st) => (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            icon={PhoneCall}
            title="No callback requests"
            children="Customer callback requests submitted from the portal appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Requested</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Preferred time</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => {
                  const dt = c.createdAt?.toDate
                    ? c.createdAt.toDate()
                    : c.createdAt?.seconds
                    ? new Date(c.createdAt.seconds * 1000)
                    : c.requestDate
                    ? new Date(c.requestDate)
                    : null;
                  return (
                    <tr key={c.id}>
                      <td data-label="Requested" className="cell-sub">
                        {dt && !Number.isNaN(dt.getTime())
                          ? dt.toLocaleString("en-ZA")
                          : "—"}
                      </td>
                      <td data-label="Customer" className="cell-main">
                        {c.name || "Customer"}
                      </td>
                      <td data-label="Phone">
                        {c.phone ? (
                          <a href={`tel:${c.phone}`}>{c.phone}</a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td data-label="Preferred time">
                        {c.preferredTime || "Any time"}
                      </td>
                      <td data-label="Message">{c.notes || "—"}</td>
                      <td data-label="Status">
                        <select
                          className="select select--sm"
                          aria-label={`Callback status for ${c.name || c.id}`}
                          value={c.status || "pending"}
                          disabled={busyId === c.id}
                          onChange={(e) => updateStatus(c, e.target.value)}
                        >
                          <option value="pending">Pending</option>
                          <option value="contacted">Contacted</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                      <td className="actions">
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={busyId === c.id}
                          onClick={() => setToDelete(c)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Delete callback request"
          message={`Delete callback request from ${toDelete.name || toDelete.phone}?`}
          confirmLabel="Delete"
          danger
          busy={busyId === toDelete.id}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
