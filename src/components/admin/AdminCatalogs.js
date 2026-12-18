// src/components/admin/AdminCatalogs.js
import React, { useMemo, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { FilePlus2, Plus, Scissors, ShoppingBag, Users } from "lucide-react";
import { db } from "../../firebase";
import {
  DRAFT_PRODUCTS,
  DRAFT_SERVICES,
  RESEARCH_DATE,
} from "../../constants/marketCatalogDrafts";
import { recordAuditLog } from "../../utils/auditLog";
import { normalizeKey } from "../../utils/bookingUtils";
import { formatZAR, parseAmount } from "../../utils/currency";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Img,
  Initials,
  Modal,
  PageHeader,
} from "../ui";

/* ---------- Customers (Read-only) ---------- */
export function AdminCustomers({ customers, bookings }) {
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      if (b.userId) map.set(b.userId, (map.get(b.userId) || 0) + 1);
    });
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        (c.fullName || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
      );
    });
  }, [customers, search]);

  return (
    <div className="stack">
      <PageHeader
        title="Customers"
        subtitle={`${customers.length} registered customer accounts.`}
      />

      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            className="input grow"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search customers"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            children="Registered customer accounts appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Member since</th>
                  <th className="num">Bookings</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Name" className="cell-main">
                      {c.fullName || "—"}
                    </td>
                    <td data-label="Email">{c.email || "—"}</td>
                    <td data-label="Phone">{c.phone || "—"}</td>
                    <td data-label="Member since">
                      {c.memberSince
                        ? new Date(c.memberSince).toLocaleDateString("en-ZA")
                        : "—"}
                    </td>
                    <td data-label="Bookings" className="num">
                      {counts.get(c.id) || 0}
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

/* ---------- Barbers CRUD ---------- */
export function AdminBarbers({ barbers, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    specialty: "",
    experience: "",
    rating: "",
    email: "",
    uid: "",
    active: true,
  });

  const openModal = (barber = null) => {
    setError("");
    setEditing(barber || {});
    setForm({
      name: barber?.name || "",
      specialty: barber?.specialty || "",
      experience: barber?.experience || "",
      rating: barber?.rating != null ? String(barber.rating) : "",
      email: barber?.email || "",
      uid: barber?.uid || "",
      active: barber?.active !== false,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Barber name is required.");
    setBusy(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        specialty: form.specialty.trim(),
        experience: form.experience.trim(),
        email: form.email.trim(),
        uid: form.uid.trim(),
        rating: form.rating ? Number(form.rating) : null,
        active: Boolean(form.active),
        updatedAt: serverTimestamp(),
      };
      if (editing?.id) {
        await updateDoc(doc(db, "barbers", editing.id), payload);
        await recordAuditLog({
          action: "barber.update",
          targetCollection: "barbers",
          targetId: editing.id,
          summary: `Updated barber ${payload.name}`,
        });
      } else {
        const ref = await addDoc(collection(db, "barbers"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        await recordAuditLog({
          action: "barber.create",
          targetCollection: "barbers",
          targetId: ref.id,
          summary: `Added barber ${payload.name}`,
        });
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      console.error("Save barber failed:", err);
      setError("Could not save barber profile.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (barber) => {
    setError("");
    const nextActive = barber.active === false;
    try {
      await updateDoc(doc(db, "barbers", barber.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: nextActive ? "barber.activate" : "barber.deactivate",
        targetCollection: "barbers",
        targetId: barber.id,
        summary: `${nextActive ? "Activated" : "Deactivated"} barber ${barber.name}`,
      });
      await onRefresh();
    } catch {
      setError("Could not update barber status.");
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "barbers", toDelete.id));
      await recordAuditLog({
        action: "barber.remove",
        targetCollection: "barbers",
        targetId: toDelete.id,
        summary: `Removed barber profile ${toDelete.name}`,
      });
      setToDelete(null);
      await onRefresh();
    } catch {
      setError("Could not remove barber.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Barbers"
        subtitle="Manage shop barber profiles and link their Firebase Auth UIDs. Deactivating hides a barber from booking without deleting their login account."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => openModal()}>
            Add barber
          </Button>
        }
      />

      <Alert tone="info">
        A barber can only view appointments whose <code>barberUid</code> matches
        their Firebase Authentication UID.
      </Alert>
      <Alert tone="error">{error}</Alert>

      <div className="card">
        {barbers.length === 0 ? (
          <EmptyState
            icon={Scissors}
            title="No barbers configured"
            children="Add barber profiles to make them available for customer booking."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Barber</th>
                  <th>Specialty</th>
                  <th>Experience</th>
                  <th>Status</th>
                  <th>Auth link</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {barbers.map((b) => (
                  <tr key={b.id}>
                    <td data-label="Barber">
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <Initials name={b.name} size={34} />
                        <div>
                          <div className="cell-main">{b.name}</div>
                          <div className="cell-sub">{b.email || "No email"}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Specialty">{b.specialty || "—"}</td>
                    <td data-label="Experience">{b.experience || "—"}</td>
                    <td data-label="Status">
                      {b.active !== false ? (
                        <Badge tone="ok">Active</Badge>
                      ) : (
                        <Badge tone="muted">Inactive</Badge>
                      )}
                    </td>
                    <td data-label="Auth link">
                      {b.uid ? (
                        <Badge tone="ok">UID linked</Badge>
                      ) : (
                        <Badge tone="warn">Unlinked</Badge>
                      )}
                    </td>
                    <td className="actions">
                      <Button variant="ghost" size="sm" onClick={() => openModal(b)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleActive(b)}>
                        {b.active !== false ? "Deactivate" : "Activate"}
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setToDelete(b)}>
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <Modal
          title={editing.id ? `Edit ${editing.name}` : "Add barber"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save}>
            <Field label="Full name" id="b-name">
              <input
                id="b-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <div className="form-row">
              <Field label="Specialty" id="b-spec">
                <input
                  id="b-spec"
                  className="input"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                />
              </Field>
              <Field label="Experience" id="b-exp">
                <input
                  id="b-exp"
                  className="input"
                  value={form.experience}
                  onChange={(e) => setForm({ ...form, experience: e.target.value })}
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Email" id="b-email">
                <input
                  id="b-email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
              <Field label="Rating (1-5)" id="b-rating">
                <input
                  id="b-rating"
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  className="input"
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: e.target.value })}
                />
              </Field>
            </div>
            <Field
              label="Firebase Auth UID"
              id="b-uid"
              hint="Must match the barber's Auth UID in Firebase Authentication."
            >
              <input
                id="b-uid"
                className="input"
                value={form.uid}
                onChange={(e) => setForm({ ...form, uid: e.target.value })}
              />
            </Field>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Available for customer booking
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={busy}>
                Save barber
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Remove barber profile"
          message={`Remove ${toDelete.name} from the barbers directory? Their Firebase Authentication login account and existing bookings are preserved.`}
          confirmLabel="Remove"
          danger
          busy={busy}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}

/* ---------- Services CRUD ---------- */
export function AdminServices({ services, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [showDrafts, setShowDrafts] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "Haircuts & Grooming",
    description: "",
    price: "",
    duration: "30 min",
    active: true,
  });

  const nameCounts = useMemo(() => {
    const counts = new Map();
    services.forEach((s) => {
      const k = normalizeKey(s.name);
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return counts;
  }, [services]);

  const openModal = (svc = null) => {
    setError("");
    setEditing(svc || {});
    setForm({
      name: svc?.name || "",
      category: svc?.category || "Haircuts & Grooming",
      description: svc?.description || "",
      price: svc ? String(parseAmount(svc.price)) : "",
      duration: svc?.duration || "30 min",
      active: svc?.active !== false,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const numericPrice = parseAmount(form.price);
    if (!form.name.trim() || numericPrice <= 0) {
      return setError("Enter a valid service name and Rand price.");
    }
    setBusy(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim() || "Haircuts & Grooming",
        description: form.description.trim(),
        price: numericPrice,
        duration: form.duration.trim() || "30 min",
        active: Boolean(form.active),
        archived: false,
        isDraft: !form.active,
        updatedAt: serverTimestamp(),
      };
      if (editing?.id) {
        await updateDoc(doc(db, "services", editing.id), payload);
        await recordAuditLog({
          action: "service.update",
          targetCollection: "services",
          targetId: editing.id,
          summary: `Updated service ${payload.name} (${formatZAR(numericPrice)})`,
        });
      } else {
        const ref = await addDoc(collection(db, "services"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        await recordAuditLog({
          action: "service.create",
          targetCollection: "services",
          targetId: ref.id,
          summary: `Created service ${payload.name} (${formatZAR(numericPrice)})`,
        });
      }
      setEditing(null);
      await onRefresh();
    } catch {
      setError("Could not save service.");
    } finally {
      setBusy(false);
    }
  };

  const importDraftService = async (draft) => {
    setBusy(true);
    setError("");
    try {
      const ref = await addDoc(collection(db, "services"), {
        name: draft.name,
        category: draft.category,
        description: draft.description,
        price: draft.proposedPrice,
        duration: draft.duration,
        imageUrl: draft.imageUrl,
        referenceNote: draft.referenceNote,
        sourceUrl: draft.sourceUrl,
        active: false,
        archived: false,
        isDraft: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: "service.import_draft",
        targetCollection: "services",
        targetId: ref.id,
        summary: `Imported unpublished draft service ${draft.name} (${formatZAR(draft.proposedPrice)})`,
      });
      setNotice(`Saved "${draft.name}" as an unpublished draft. Edit and activate when approved.`);
      await onRefresh();
    } catch {
      setError("Could not import draft service.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (svc) => {
    const nextActive = svc.active === false;
    try {
      await updateDoc(doc(db, "services", svc.id), {
        active: nextActive,
        isDraft: !nextActive,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: nextActive ? "service.activate" : "service.deactivate",
        targetCollection: "services",
        targetId: svc.id,
        summary: `${nextActive ? "Published" : "Deactivated"} service ${svc.name}`,
      });
      await onRefresh();
    } catch {
      setError("Could not update service visibility.");
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "services", toDelete.id));
      await recordAuditLog({
        action: "service.delete",
        targetCollection: "services",
        targetId: toDelete.id,
        summary: `Deleted service ${toDelete.name}`,
      });
      setToDelete(null);
      await onRefresh();
    } catch {
      setError("Could not delete service.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Services"
        subtitle="Manage active services and review unpublished South African market drafts."
        actions={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="ghost" icon={FilePlus2} onClick={() => setShowDrafts(true)}>
              SA Market Drafts
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => openModal()}>
              Add service
            </Button>
          </div>
        }
      />

      <Alert tone="info">
        Legacy Firestore service records stored with string prices (such as &quot;$30&quot;)
        are preserved untouched until you edit them. Drafts remain hidden from customers
        until activated.
      </Alert>
      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="card">
        {services.length === 0 ? (
          <EmptyState
            icon={Scissors}
            title="No Firestore services"
            children="Add services or import a South African draft proposal."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th className="num">Price (ZAR)</th>
                  <th>Status</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((s) => {
                  const isDup = (nameCounts.get(normalizeKey(s.name)) || 0) > 1;
                  return (
                    <tr key={s.id}>
                      <td data-label="Service">
                        <span className="cell-main">{s.name}</span>{" "}
                        {isDup && <Badge tone="warn">Duplicate</Badge>}
                        {s.description && <div className="cell-sub">{s.description}</div>}
                      </td>
                      <td data-label="Category">{s.category || "Haircuts & Grooming"}</td>
                      <td data-label="Duration">{s.duration}</td>
                      <td data-label="Price (ZAR)" className="num">
                        {formatZAR(s.price)}
                      </td>
                      <td data-label="Status">
                        {s.active !== false ? (
                          <Badge tone="ok">Active</Badge>
                        ) : (
                          <Badge tone="muted">Draft</Badge>
                        )}
                      </td>
                      <td className="actions">
                        <Button variant="ghost" size="sm" onClick={() => openModal(s)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleActive(s)}>
                          {s.active !== false ? "Deactivate" : "Publish"}
                        </Button>
                        <Button variant="danger" size="sm" onClick={() => setToDelete(s)}>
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

      {editing && (
        <Modal
          title={editing.id ? `Edit ${editing.name}` : "Add service"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save}>
            <Field label="Service name" id="s-name">
              <input
                id="s-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Category" id="s-cat">
              <input
                id="s-cat"
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Field>
            <Field label="Description" id="s-desc">
              <textarea
                id="s-desc"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div className="form-row">
              <Field label="Price (ZAR)" id="s-price">
                <input
                  id="s-price"
                  type="number"
                  step="0.01"
                  min="1"
                  className="input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </Field>
              <Field label="Duration" id="s-dur">
                <input
                  id="s-dur"
                  className="input"
                  placeholder="30 min"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  required
                />
              </Field>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Published in customer booking catalogue
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={busy}>
                Save service
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {showDrafts && (
        <Modal
          title={`SA Market Service Drafts (${RESEARCH_DATE})`}
          onClose={() => setShowDrafts(false)}
        >
          <p className="cell-sub" style={{ marginBottom: 14 }}>
            Competitor reference prices from South African barbershops. Importing adds
            a record as an <strong>unpublished draft</strong> so you can review and
            confirm BarberZ pricing before publishing.
          </p>
          <div>
            {DRAFT_SERVICES.map((d) => {
              const exists = nameCounts.has(normalizeKey(d.name));
              return (
                <div key={d.name} className="list-row">
                  <div className="list-row__main">
                    <div className="cell-main">
                      {d.name} ({formatZAR(d.proposedPrice)} • {d.duration})
                    </div>
                    <div className="cell-sub">{d.referenceNote}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={exists || busy}
                    onClick={() => importDraftService(d)}
                  >
                    {exists ? "In catalogue" : "Import draft"}
                  </Button>
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete service"
          message={`Delete "${toDelete.name}" from Firestore? Historical bookings keep their own saved price snapshot.`}
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}

/* ---------- Products CRUD ---------- */
export function AdminProducts({ products, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [showDrafts, setShowDrafts] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "",
    brand: "",
    size: "",
    category: "Grooming",
    description: "",
    price: "",
    stock: "",
    imageUrl: "",
    active: true,
  });

  const existingNames = useMemo(
    () => new Set(products.map((p) => normalizeKey(p.name))),
    [products]
  );

  const openModal = (prod = null) => {
    setError("");
    setEditing(prod || {});
    setForm({
      name: prod?.name || "",
      brand: prod?.brand || "",
      size: prod?.size || "",
      category: prod?.category || "Grooming",
      description: prod?.description || "",
      price: prod ? String(parseAmount(prod.price)) : "",
      stock: typeof prod?.stock === "number" ? String(prod.stock) : "",
      imageUrl: prod?.imageUrl || "",
      active: prod?.active !== false,
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const numPrice = parseAmount(form.price);
    if (!form.name.trim() || numPrice <= 0) {
      return setError("Enter a valid product name and Rand price.");
    }
    const parsedStock =
      form.stock.trim() === "" ? null : Math.max(0, parseInt(form.stock, 10) || 0);

    setBusy(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        size: form.size.trim(),
        category: form.category.trim() || "Grooming",
        description: form.description.trim(),
        price: numPrice,
        stock: parsedStock,
        imageUrl: form.imageUrl.trim(),
        active: Boolean(form.active),
        archived: false,
        isDraft: !form.active,
        updatedAt: serverTimestamp(),
      };
      if (editing?.id) {
        await updateDoc(doc(db, "products", editing.id), payload);
        await recordAuditLog({
          action: "product.update",
          targetCollection: "products",
          targetId: editing.id,
          summary: `Updated product ${payload.name} (${formatZAR(numPrice)})`,
        });
      } else {
        const ref = await addDoc(collection(db, "products"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        await recordAuditLog({
          action: "product.create",
          targetCollection: "products",
          targetId: ref.id,
          summary: `Added product ${payload.name} (${formatZAR(numPrice)})`,
        });
      }
      setEditing(null);
      await onRefresh();
    } catch {
      setError("Could not save product.");
    } finally {
      setBusy(false);
    }
  };

  const importDraftProduct = async (draft) => {
    setBusy(true);
    setError("");
    try {
      const ref = await addDoc(collection(db, "products"), {
        name: draft.name,
        brand: draft.brand,
        size: draft.size,
        category: draft.category,
        description: draft.description,
        price: draft.proposedPrice,
        stock: null, // Must be verified before publishing
        imageUrl: draft.imageUrl,
        referenceNote: draft.referenceNote,
        sourceUrl: draft.sourceUrl,
        active: false,
        archived: false,
        isDraft: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: "product.import_draft",
        targetCollection: "products",
        targetId: ref.id,
        summary: `Imported unpublished draft product ${draft.name}`,
      });
      setNotice(`Saved "${draft.name}" as an unpublished draft. Verify stock and price before publishing.`);
      await onRefresh();
    } catch {
      setError("Could not import draft product.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (prod) => {
    const nextActive = prod.active === false;
    try {
      await updateDoc(doc(db, "products", prod.id), {
        active: nextActive,
        isDraft: !nextActive,
        updatedAt: serverTimestamp(),
      });
      await recordAuditLog({
        action: nextActive ? "product.activate" : "product.deactivate",
        targetCollection: "products",
        targetId: prod.id,
        summary: `${nextActive ? "Published" : "Hidden"} product ${prod.name}`,
      });
      await onRefresh();
    } catch {
      setError("Could not update product visibility.");
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Products"
        subtitle="Manage grooming products, verified stock levels, and unpublished SA market drafts."
        actions={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="ghost" icon={FilePlus2} onClick={() => setShowDrafts(true)}>
              SA Product Drafts
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => openModal()}>
              Add product
            </Button>
          </div>
        }
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="card">
        {products.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No products found"
            children="Add grooming products or import a South African draft proposal."
          />
        ) : (
          <div className="table-wrap">
            <table className="data stack">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num">Price (ZAR)</th>
                  <th className="num">Stock</th>
                  <th>Status</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Product">
                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <div style={{ width: 42, height: 42, borderRadius: 4, overflow: "hidden", flex: "none" }}>
                          <Img src={p.imageUrl} alt={p.name} />
                        </div>
                        <div>
                          <div className="cell-main">{p.name}</div>
                          {(p.brand || p.category) && (
                            <div className="cell-sub">
                              {[p.brand, p.size, p.category].filter(Boolean).join(" • ")}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td data-label="Price (ZAR)" className="num">
                      {formatZAR(p.price)}
                    </td>
                    <td data-label="Stock" className="num">
                      {typeof p.stock === "number" ? (
                        p.stock <= 0 ? (
                          <Badge tone="danger">Out (0)</Badge>
                        ) : p.stock <= 5 ? (
                          <Badge tone="warn">Low ({p.stock})</Badge>
                        ) : (
                          p.stock
                        )
                      ) : (
                        <span className="cell-sub">Unverified</span>
                      )}
                    </td>
                    <td data-label="Status">
                      {p.active !== false ? (
                        <Badge tone="ok">Active</Badge>
                      ) : (
                        <Badge tone="muted">Draft / Hidden</Badge>
                      )}
                    </td>
                    <td className="actions">
                      <Button variant="ghost" size="sm" onClick={() => openModal(p)}>
                        Edit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleActive(p)}>
                        {p.active !== false ? "Hide" : "Publish"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <Modal
          title={editing.id ? `Edit ${editing.name}` : "Add product"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={save}>
            <Field label="Product name" id="p-name">
              <input
                id="p-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <div className="form-row">
              <Field label="Brand" id="p-brand">
                <input
                  id="p-brand"
                  className="input"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                />
              </Field>
              <Field label="Size / variant" id="p-size">
                <input
                  id="p-size"
                  className="input"
                  placeholder="125 ml"
                  value={form.size}
                  onChange={(e) => setForm({ ...form, size: e.target.value })}
                />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Price (ZAR)" id="p-price">
                <input
                  id="p-price"
                  type="number"
                  step="0.01"
                  min="1"
                  className="input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </Field>
              <Field label="Verified stock" id="p-stock" hint="Leave blank if uncounted.">
                <input
                  id="p-stock"
                  type="number"
                  min="0"
                  className="input"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Category" id="p-cat">
              <input
                id="p-cat"
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </Field>
            <Field label="Image path or URL" id="p-img">
              <input
                id="p-img"
                className="input"
                placeholder="/images/beardOil.webp"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              />
            </Field>
            <Field label="Description" id="p-desc">
              <textarea
                id="p-desc"
                className="textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: "0.9rem" }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Visible in customer shop
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={busy}>
                Save product
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {showDrafts && (
        <Modal
          title={`SA Market Product Drafts (${RESEARCH_DATE})`}
          onClose={() => setShowDrafts(false)}
        >
          <p className="cell-sub" style={{ marginBottom: 14 }}>
            South African retail reference prices. Imported items are saved as{" "}
            <strong>unpublished drafts</strong> with unverified stock until
            BarberZ confirms supplier stock and selling prices.
          </p>
          <div>
            {DRAFT_PRODUCTS.map((d) => {
              const exists = existingNames.has(normalizeKey(d.name));
              return (
                <div key={d.name} className="list-row">
                  <div className="list-row__main">
                    <div className="cell-main">
                      {d.name} ({formatZAR(d.proposedPrice)})
                    </div>
                    <div className="cell-sub">{d.referenceNote}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={exists || busy}
                    onClick={() => importDraftProduct(d)}
                  >
                    {exists ? "In catalogue" : "Import draft"}
                  </Button>
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
