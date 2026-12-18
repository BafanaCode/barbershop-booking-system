// src/hooks/useCatalog.js
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db, isFirebaseAvailable } from "../firebase";
import { FALLBACK_SERVICES } from "../utils/shopData";
import { normalizeKey, parseDurationMinutes } from "../utils/bookingUtils";
import { parseAmount } from "../utils/currency";
import { serviceImage } from "../utils/images";

function toService(raw, id) {
  return {
    id: id || normalizeKey(raw.name),
    name: raw.name,
    description: raw.description || "",
    category: raw.category || "Haircuts & Grooming",
    price: parseAmount(raw.price),
    duration: raw.duration || "30 min",
    durationMin: parseDurationMinutes(raw.duration),
    image: raw.imageUrl || serviceImage(raw.name),
    active: raw.active !== false,
    archived: Boolean(raw.archived),
    isDraft: Boolean(raw.isDraft),
    fromFirestore: Boolean(id),
  };
}

export function mergeServices(firestoreDocs, { includeInactive = false } = {}) {
  const byKey = new Map();
  firestoreDocs.forEach((d) => {
    if (!d.name) return;
    if (!includeInactive && (d.active === false || d.archived === true)) return;
    const key = normalizeKey(d.name);
    if (!byKey.has(key)) byKey.set(key, toService(d, d.id));
  });
  FALLBACK_SERVICES.forEach((s) => {
    const key = normalizeKey(s.name);
    if (!byKey.has(key)) byKey.set(key, toService(s, null));
  });
  return Array.from(byKey.values());
}

export function useServices() {
  const [state, setState] = useState({ services: [], loading: true, error: "" });
  useEffect(() => {
    let alive = true;
    (async () => {
      let docs = [];
      let error = "";
      if (isFirebaseAvailable && db) {
        try {
          const snap = await getDocs(collection(db, "services"));
          docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        } catch (e) {
          error = "Live service prices could not be loaded.";
        }
      }
      if (alive) {
        setState({ services: mergeServices(docs), loading: false, error });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export function useBarbers() {
  const [state, setState] = useState({ barbers: [], loading: true, error: "" });
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!isFirebaseAvailable || !db) {
        if (alive) {
          setState({ barbers: [], loading: false, error: "Barber list unavailable." });
        }
        return;
      }
      try {
        const snap = await getDocs(collection(db, "barbers"));
        const barbers = snap.docs
          .map((d) => {
            const r = d.data();
            return {
              id: d.id,
              uid: r.uid || null,
              key: r.uid || d.id,
              name: r.name,
              specialty: r.specialty || "",
              experience: r.experience || "",
              rating: typeof r.rating === "number" ? r.rating : null,
              email: r.email || "",
              active: r.active !== false,
            };
          })
          .filter((b) => b.name && b.active !== false);
        if (alive) setState({ barbers, loading: false, error: "" });
      } catch (e) {
        if (alive) {
          setState({ barbers: [], loading: false, error: "Barber list could not be loaded." });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export function mapReview(d) {
  const ts = d.timestamp?.toDate
    ? d.timestamp.toDate()
    : d.timestamp
    ? new Date(d.timestamp)
    : null;
  return {
    id: d.id,
    rating: Number(d.rating) || 0,
    text: d.reviewText || d.comment || "",
    name: d.customerName || "Customer",
    barber: d.barberName || "",
    service: d.serviceName || "",
    date: ts && !Number.isNaN(ts.getTime()) ? ts : null,
    userId: d.userId || null,
  };
}

export function useReviews() {
  const [state, setState] = useState({ reviews: [], loading: true });
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!isFirebaseAvailable || !db) {
        if (alive) setState({ reviews: [], loading: false });
        return;
      }
      try {
        const snap = await getDocs(collection(db, "reviews"));
        const reviews = snap.docs
          .map((d) => mapReview({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
        if (alive) setState({ reviews, loading: false });
      } catch (e) {
        if (alive) setState({ reviews: [], loading: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
