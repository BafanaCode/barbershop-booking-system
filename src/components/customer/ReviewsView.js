// src/components/customer/ReviewsView.js
import React, { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { Star } from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { mapReview } from "../../hooks/useCatalog";
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Icon,
  PageHeader,
  Spinner,
  Stars,
} from "../ui";

export default function ReviewsView() {
  const { user, profile } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [completedBookings, setCompletedBookings] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!isFirebaseAvailable || !db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [revSnap, bookSnap] = await Promise.all([
        getDocs(collection(db, "reviews")),
        user
          ? getDocs(
              query(collection(db, "bookings"), where("userId", "==", user.uid))
            )
          : Promise.resolve({ docs: [] }),
      ]);

      const loadedReviews = revSnap.docs
        .map((d) => mapReview({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
      setReviews(loadedReviews);

      const completed = bookSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((b) => b.status === "completed");
      setCompletedBookings(completed);
      if (completed.length > 0 && !selectedBookingId) {
        setSelectedBookingId(completed[0].id);
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
      setError("Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [user, selectedBookingId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const booking = completedBookings.find((b) => b.id === selectedBookingId);
    if (!booking) {
      setError("Select a completed appointment to review.");
      return;
    }
    if (!reviewText.trim()) {
      setError("Write a short comment about your visit.");
      return;
    }

    setBusy(true);
    try {
      const customerName =
        profile?.fullName || user?.displayName || user?.email || "Customer";
      await addDoc(collection(db, "reviews"), {
        userId: user.uid,
        customerName,
        barberName: booking.barber?.name || "Barber",
        barberSpecialty: booking.barber?.specialty || "",
        serviceName: booking.service?.name || "Service",
        rating: Number(rating),
        reviewText: reviewText.trim(),
        timestamp: serverTimestamp(),
      });
      setReviewText("");
      setRating(5);
      setNotice("Thank you. Your review has been published.");
      await load();
    } catch (err) {
      console.error("Review submit failed:", err);
      setError("Could not submit your review. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Customer Reviews"
        subtitle="Share feedback on your completed appointments."
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="grid-main">
        <div className="card">
          <div className="card__head">
            <h2>All reviews ({reviews.length})</h2>
          </div>
          {loading ? (
            <Spinner label="Loading reviews" />
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews yet"
              children="Reviews from verified appointments will appear here."
            />
          ) : (
            <div>
              {reviews.map((rev) => (
                <div key={rev.id} className="list-row" style={{ alignItems: "flex-start" }}>
                  <div className="list-row__main">
                    <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 4 }}>
                      <Stars value={rev.rating} />
                      <span className="cell-sub">
                        {rev.name}
                        {rev.service ? ` • ${rev.service}` : ""}
                        {rev.barber ? ` with ${rev.barber}` : ""}
                      </span>
                    </div>
                    <p style={{ fontSize: "0.94rem" }}>{rev.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card__head">
            <h2>Write a review</h2>
          </div>
          <div className="card__body">
            {completedBookings.length === 0 ? (
              <EmptyState
                title="No completed visits yet"
                children="Once a barber marks your appointment as completed, you can leave a review here."
              />
            ) : (
              <form onSubmit={handleSubmit}>
                <Field label="Completed appointment" id="rev-booking">
                  <select
                    id="rev-booking"
                    className="select"
                    value={selectedBookingId}
                    onChange={(e) => setSelectedBookingId(e.target.value)}
                    disabled={busy}
                  >
                    {completedBookings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.service?.name} with {b.barber?.name} ({b.date})
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Rating" id="rev-rating">
                  <div style={{ display: "flex", gap: 6 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`btn btn--sm ${
                          rating >= n ? "btn--primary" : "btn--ghost"
                        }`}
                        aria-label={`${n} star${n > 1 ? "s" : ""}`}
                        onClick={() => setRating(n)}
                      >
                        <Icon as={Star} size={15} /> {n}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Your feedback" id="rev-text">
                  <textarea
                    id="rev-text"
                    className="textarea"
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Tell us about your haircut or service..."
                    disabled={busy}
                    required
                  />
                </Field>

                <Button type="submit" variant="dark" block loading={busy}>
                  Submit review
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
