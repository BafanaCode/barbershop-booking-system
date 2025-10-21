// src/components/Reviews.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

function Reviews() {
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(5);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch reviews when component mounts
  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      if (!isFirebaseAvailable) {
        // Use mock data when Firebase is unavailable
        const mockReviews = getMockData("reviews") || [
          {
            id: "1",
            customerName: "John Doe",
            rating: 5,
            reviewText: "Excellent service! The barber was very professional.",
            timestamp: new Date().toISOString(),
          },
          {
            id: "2",
            customerName: "Jane Smith",
            rating: 4,
            reviewText: "Great haircut, will definitely come back.",
            timestamp: new Date().toISOString(),
          },
        ];
        setReviews(mockReviews);
        setLoading(false);
        return;
      }

      const q = query(collection(db, "reviews"), orderBy("timestamp", "desc"));

      const querySnapshot = await getDocs(q);
      const reviewsData = [];

      querySnapshot.forEach((doc) => {
        reviewsData.push({
          id: doc.id,
          ...doc.data(),
        });
      });

      setReviews(reviewsData);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      setError("Failed to load reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!reviewText.trim()) {
      setError("Please enter a review.");
      return;
    }

    if (!auth.currentUser) {
      setError("You must be logged in to submit a review.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const reviewData = {
        customerName: auth.currentUser.displayName || auth.currentUser.email,
        rating: parseInt(rating),
        reviewText: reviewText.trim(),
        timestamp: serverTimestamp(),
        userId: auth.currentUser.uid,
      };

      if (!isFirebaseAvailable) {
        // Mock submission for when Firebase is unavailable
        const newReview = {
          id: Date.now().toString(),
          ...reviewData,
          timestamp: new Date().toISOString(),
        };
        setReviews([newReview, ...reviews]);
      } else {
        await addDoc(collection(db, "reviews"), reviewData);
        // Refresh reviews after submission
        await fetchReviews();
      }

      // Reset form
      setReviewText("");
      setRating(5);
      setSuccess("Review submitted successfully!");

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      console.error("Error submitting review:", error);
      setError("Failed to submit review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, index) => (
      <span key={index} className={index < rating ? "star filled" : "star"}>
        ★
      </span>
    ));
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "Unknown date";

    let date;
    if (timestamp.toDate) {
      // Firestore timestamp
      date = timestamp.toDate();
    } else {
      // Regular date string
      date = new Date(timestamp);
    }

    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  return (
    <div className="reviews-section">
      <h2>Customer Reviews</h2>

      {/* Review Submission Form */}
      <div className="welcome-card">
        <h3 className="section-subtitle">Leave a Review</h3>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSubmitReview} className="review-form">
          <div className="form-group">
            <label htmlFor="rating">Rating:</label>
            <select
              id="rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="form-input rating-select"
            >
              <option value={5}>5 Stars - Excellent</option>
              <option value={4}>4 Stars - Very Good</option>
              <option value={3}>3 Stars - Good</option>
              <option value={2}>2 Stars - Fair</option>
              <option value={1}>1 Star - Poor</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="reviewText">Your Review:</label>
            <textarea
              id="reviewText"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share your experience with us..."
              className="form-input review-textarea"
              rows={4}
              maxLength={500}
            />
            <small className="character-count">
              {reviewText.length}/500 characters
            </small>
          </div>

          <button
            type="submit"
            disabled={submitting || !reviewText.trim()}
            className="btn-primary submit-review-btn"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </div>

      {/* Reviews Display */}
      <div className="welcome-card">
        <h3 className="section-subtitle">All Reviews ({reviews.length})</h3>

        {loading ? (
          <div className="loading-indicator">Loading reviews...</div>
        ) : reviews.length > 0 ? (
          <div className="reviews-list">
            {reviews.map((review) => (
              <div key={review.id} className="review-card">
                <div className="review-header">
                  <div className="reviewer-info">
                    <h4 className="reviewer-name">{review.customerName}</h4>
                    <div className="review-rating">
                      {renderStars(review.rating)}
                      <span className="rating-number">({review.rating}/5)</span>
                    </div>
                  </div>
                  <div className="review-date">
                    {formatDate(review.timestamp)}
                  </div>
                </div>
                <div className="review-content">
                  <p>{review.reviewText}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-reviews">
            <p>No reviews yet. Be the first to leave a review!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Reviews;
