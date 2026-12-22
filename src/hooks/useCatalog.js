// src/hooks/useCatalog.js
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db, isFirebaseAvailable } from "../firebase";
import { FALLBACK_SERVICES } from "../utils/shopData";
import { normalizeKey, parseDurationMinutes } from "../utils/bookingUtils";
import { parseAmount } from "../utils/currency";
import { serviceImage } from "../utils/images";

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = {
  services: null,
  barbers: null,
  reviews: null,
};
const inflight = {
  services: null,
  barbers: null,
  reviews: null,
};

export function invalidateCatalogCache() {
  cache.services = null;
  cache.barbers = null;
  cache.reviews = null;
  inflight.services = null;
  inflight.barbers = null;
  inflight.reviews = null;
}

function isFresh(entry) {
  return Boolean(entry && Date.now() - entry.ts < CACHE_TTL_MS);
}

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
  const [state, setState] = useState(() =>
    isFresh(cache.services)
      ? { services: cache.services.data, loading: false, error: "" }
      : { services: [], loading: true, error: "" }
  );

  useEffect(() => {
    if (isFresh(cache.services)) return undefined;
    let alive = true;
    if (!inflight.services) {
      inflight.services = (async () => {
        let docs = [];
        let error = "";
        if (isFirebaseAvailable && db) {
          try {
            const snap = await getDocs(collection(db, "services"));
            docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          } catch (e) {
            error = "Could not load live service prices.";
          }
        }
        const merged = mergeServices(docs);
        if (!error) cache.services = { data: merged, ts: Date.now() };
        return { services: merged, error };
      })().finally(() => {
        inflight.services = null;
      });
    }
    inflight.services.then(({ services, error }) => {
      if (alive) setState({ services, loading: false, error });
    });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

export function useBarbers() {
  const [state, setState] = useState(() =>
    isFresh(cache.barbers)
      ? { barbers: cache.barbers.data, loading: false, error: "" }
      : { barbers: [], loading: true, error: "" }
  );

  useEffect(() => {
    if (isFresh(cache.barbers)) return undefined;
    let alive = true;
    if (!inflight.barbers) {
      inflight.barbers = (async () => {
        if (!isFirebaseAvailable || !db) {
          return { barbers: [], error: "Barber list unavailable." };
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
          cache.barbers = { data: barbers, ts: Date.now() };
          return { barbers, error: "" };
        } catch (e) {
          return { barbers: [], error: "Could not load barbers." };
        }
      })().finally(() => {
        inflight.barbers = null;
      });
    }
    inflight.barbers.then(({ barbers, error }) => {
      if (alive) setState({ barbers, loading: false, error });
    });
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
  const [state, setState] = useState(() =>
    isFresh(cache.reviews)
      ? { reviews: cache.reviews.data, loading: false }
      : { reviews: [], loading: true }
  );

  useEffect(() => {
    if (isFresh(cache.reviews)) return undefined;
    let alive = true;
    if (!inflight.reviews) {
      inflight.reviews = (async () => {
        if (!isFirebaseAvailable || !db) {
          return [];
        }
        try {
          const snap = await getDocs(collection(db, "reviews"));
          const reviews = snap.docs
            .map((d) => mapReview({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
          cache.reviews = { data: reviews, ts: Date.now() };
          return reviews;
        } catch (e) {
          return [];
        }
      })().finally(() => {
        inflight.reviews = null;
      });
    }
    inflight.reviews.then((reviews) => {
      if (alive) setState({ reviews, loading: false });
    });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
