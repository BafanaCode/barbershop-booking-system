// src/components/AdminDashboard.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  collection,
  getDocs,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { logout } from "../utils/auth";
import WeeklyBookingsReport from "./WeeklyBookingsReport";

function AdminDashboard() {
  const navigate = useNavigate();
  const [allBookings, setAllBookings] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [allBarbers, setAllBarbers] = useState([]);
  const [allReviews, setAllReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("overview");
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalCustomers: 0,
    totalBarbers: 0,
    totalRevenue: 0,
    todayBookings: 0,
  });

  // Fetch all system data
  useEffect(() => {
    const fetchAdminData = async () => {
      setLoading(true);
      try {
        if (!isFirebaseAvailable) {
          // Use mock data
          const mockBookings = getMockData("bookings");
          const mockUsers = getMockData("users") || [];
          const mockBarbers = getMockData("barbers") || [];
          const mockReviews = getMockData("reviews") || [];

          setAllBookings(mockBookings);
          setAllUsers(mockUsers);
          setAllBarbers(mockBarbers);
          setAllReviews(mockReviews);

          // Calculate mock stats
          const today = new Date().toISOString().split("T")[0];
          const todayBookings = mockBookings.filter(
            (b) => b.date === today
          ).length;
          const totalRevenue = mockBookings.reduce(
            (sum, b) => {
              const price = b.service?.price;
              const numericPrice = typeof price === 'string' 
                ? parseInt(price.replace('R', '')) 
                : (price || 45);
              return sum + numericPrice;
            },
            0
          );

          setStats({
            totalBookings: mockBookings.length,
            totalCustomers: mockUsers.length,
            totalBarbers: mockBarbers.length,
            totalRevenue,
            todayBookings,
          });
        } else {
          // Fetch from Firebase
          const [bookingsSnapshot, usersSnapshot, reviewsSnapshot] = await Promise.all([
            getDocs(query(collection(db, "bookings"), orderBy("date", "desc"))),
            getDocs(collection(db, "users")),
            getDocs(query(collection(db, "reviews"), orderBy("date", "desc"))),
          ]);

          // Process bookings
          const bookings = [];
          bookingsSnapshot.forEach((doc) => {
            bookings.push({
              id: doc.id,
              ...doc.data(),
            });
          });

          // Process users
          const users = [];
          usersSnapshot.forEach((doc) => {
            users.push({
              id: doc.id,
              ...doc.data(),
            });
          });

          // Process reviews
          const reviews = [];
          reviewsSnapshot.forEach((doc) => {
            reviews.push({
              id: doc.id,
              ...doc.data(),
            });
          });

          setAllBookings(bookings);
          setAllUsers(users);
          setAllReviews(reviews);

          // Calculate real stats
          const today = new Date().toISOString().split("T")[0];
          const todayBookings = bookings.filter(
            (b) => b.date === today
          ).length;
          const totalRevenue = bookings.reduce(
            (sum, b) => {
              const price = b.service?.price;
              const numericPrice = typeof price === 'string' 
                ? parseInt(price.replace('R', '')) 
                : (price || 0);
              return sum + numericPrice;
            },
            0
          );

          setStats({
            totalBookings: bookings.length,
            totalCustomers: users.length,
            totalBarbers: 0, // You might want to fetch barbers separately
            totalRevenue,
            todayBookings,
          });
        }
      } catch (error) {
        console.error("Error fetching admin data:", error);
        setError("Failed to load admin data. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const handleBookingStatusUpdate = async (bookingId, newStatus) => {
    try {
      if (!isFirebaseAvailable) {
        setAllBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: newStatus }
              : booking
          )
        );
      } else {
        await updateDoc(doc(db, "bookings", bookingId), {
          status: newStatus,
        });

        setAllBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: newStatus }
              : booking
          )
        );
      }
    } catch (error) {
      console.error("Error updating booking status:", error);
      setError("Failed to update booking status.");
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm("Are you sure you want to delete this booking?"))
      return;

    try {
      if (!isFirebaseAvailable) {
        setAllBookings((prev) =>
          prev.filter((booking) => booking.id !== bookingId)
        );
      } else {
        await deleteDoc(doc(db, "bookings", bookingId));
        setAllBookings((prev) =>
          prev.filter((booking) => booking.id !== bookingId)
        );
      }
    } catch (error) {
      console.error("Error deleting booking:", error);
      setError("Failed to delete booking.");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/admin-login");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const renderOverview = () => (
    <div className="admin-overview">
      <div className="welcome-card">
        <h2>System Overview</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <h3>{stats.totalBookings}</h3>
            <p>Total Bookings</p>
          </div>
          <div className="stat-card">
            <h3>{stats.totalCustomers}</h3>
            <p>Total Customers</p>
          </div>
          <div className="stat-card">
            <h3>{stats.totalBarbers}</h3>
            <p>Total Barbers</p>
          </div>
          <div className="stat-card">
            <h3>R{stats.totalRevenue}</h3>
            <p>Total Revenue</p>
          </div>
          <div className="stat-card">
            <h3>{stats.todayBookings}</h3>
            <p>Today's Bookings</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderBookings = () => (
    <div className="admin-bookings">
      <div className="admin-content-card">
        <h3 className="section-subtitle">All Bookings Management</h3>
        {allBookings.length > 0 ? (
          <div className="bookings-list">
            {allBookings.map((booking) => (
              <div key={booking.id} className="booking-card admin-booking-card">
                <div className="booking-date">
                  <span className="date-number">
                    {new Date(booking.date).getDate()}
                  </span>
                  <span className="date-month">
                    {new Date(booking.date).toLocaleString("default", {
                      month: "short",
                    })}
                  </span>
                </div>
                <div className="booking-details">
                  <h4>{booking.service?.name}</h4>
                  <p>
                    <strong>Customer:</strong>{" "}
                    {booking.customerName || booking.userId}
                  </p>
                  <p>
                    <strong>Barber:</strong> {booking.barber?.name}
                  </p>
                  <p>
                    <strong>Time:</strong> {booking.time}
                  </p>
                  <p>
                    <strong>Price:</strong> {booking.service?.price || "N/A"}
                  </p>
                  <div className="booking-status-section">
                    <span className={`appointment-status ${booking.status}`}>
                      {booking.status}
                    </span>
                    <div className="admin-controls">
                      <select
                        value={booking.status}
                        onChange={(e) =>
                          handleBookingStatusUpdate(booking.id, e.target.value)
                        }
                        className="status-select"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="btn-small btn-danger"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-appointments">
            <p>No bookings found.</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="admin-users">
      <div className="admin-content-card">
        <h3 className="section-subtitle">User Management</h3>
        <div className="users-management-grid">
          {/* Customers Section */}
          <div className="user-section-container">
            <div className="user-section-header">
              <h4>Customers ({stats.totalCustomers})</h4>
            </div>
            <div className="users-grid">
              {allUsers
                .filter((user) => user.role === "customer")
                .map((user) => (
                  <div key={user.id} className="user-management-card">
                    <div className="user-card-header">
                      <h5>{user.fullName || user.email}</h5>
                      <span className="user-role-badge customer">Customer</span>
                    </div>
                    <div className="user-card-content">
                      <div className="user-info-row">
                        <span className="info-label">Email:</span>
                        <span className="info-value">{user.email}</span>
                      </div>
                      <div className="user-info-row">
                        <span className="info-label">Member Since:</span>
                        <span className="info-value">
                          {user.memberSince
                            ? new Date(user.memberSince).toLocaleDateString()
                            : "N/A"}
                        </span>
                      </div>
                      {user.phone && (
                        <div className="user-info-row">
                          <span className="info-label">Phone:</span>
                          <span className="info-value">{user.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Barbers Section */}
          <div className="user-section-container">
            <div className="user-section-header">
              <h4>Barbers ({stats.totalBarbers})</h4>
            </div>
            <div className="users-grid">
              {allBarbers.map((barber) => (
                <div key={barber.id} className="user-management-card">
                  <div className="user-card-header">
                    <h5>{barber.fullName || barber.email}</h5>
                    <span className="user-role-badge barber">Barber</span>
                  </div>
                  <div className="user-card-content">
                    <div className="user-info-row">
                      <span className="info-label">Email:</span>
                      <span className="info-value">{barber.email}</span>
                    </div>
                    <div className="user-info-row">
                      <span className="info-label">Specialties:</span>
                      <span className="info-value">
                        {barber.specialties?.join(", ") || "N/A"}
                      </span>
                    </div>
                    {barber.phone && (
                      <div className="user-info-row">
                        <span className="info-label">Phone:</span>
                        <span className="info-value">{barber.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderReviews = () => {
    const renderStars = (rating) => {
      return Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={index < rating ? "star filled" : "star"}>
          ★
        </span>
      ));
    };

    const formatDate = (date) => {
      if (!date) return "Unknown date";
      
      let dateObj;
      if (date.toDate) {
        // Firestore timestamp
        dateObj = date.toDate();
      } else {
        // Regular date
        dateObj = new Date(date);
      }
      
      return dateObj.toLocaleDateString() + " " + dateObj.toLocaleTimeString([], { 
        hour: "2-digit", 
        minute: "2-digit" 
      });
    };

    return (
      <div className="admin-section">
        <div className="section-header">
          <h2>Customer Reviews</h2>
          <p>View all customer feedback and ratings</p>
        </div>

        {allReviews.length === 0 ? (
          <div className="welcome-card">
            <div className="no-data">
              <h3>No Reviews Yet</h3>
              <p>Customer reviews will appear here once they start leaving feedback.</p>
            </div>
          </div>
        ) : (
          <div className="reviews-grid">
            {allReviews.map((review) => (
              <div key={review.id} className="review-admin-card">
                <div className="review-header">
                  <div className="customer-info">
                    <h4 className="customer-name">{review.customerName}</h4>
                    <p className="barber-name">Barber: <strong>{review.barberName}</strong></p>
                  </div>
                  <div className="review-rating">
                    <div className="stars">
                      {renderStars(review.rating)}
                    </div>
                    <span className="rating-number">({review.rating}/5)</span>
                  </div>
                </div>
                
                <div className="review-content">
                  <p className="review-comment">"{review.comment}"</p>
                </div>
                
                <div className="review-footer">
                  <span className="review-date">
                    {formatDate(review.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="reviews-stats">
          <div className="stat-card">
            <h3>Total Reviews</h3>
            <p className="stat-number">{allReviews.length}</p>
          </div>
          <div className="stat-card">
            <h3>Average Rating</h3>
            <p className="stat-number">
              {allReviews.length > 0 
                ? (allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length).toFixed(1)
                : "0.0"
              }
            </p>
          </div>
          <div className="stat-card">
            <h3>5-Star Reviews</h3>
            <p className="stat-number">
              {allReviews.filter(r => r.rating === 5).length}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="dashboard-section admin-dashboard"
      style={{
        backgroundImage: "url('/images/image2.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        minHeight: "100vh",
      }}
    >
      {/* Header */}
      <div className="barber-header admin-header">
        <div className="barber-info">
          <h1>Admin Dashboard</h1>
          <p>System Management Portal</p>
        </div>
        <button onClick={handleLogout} className="btn-secondary">
          Logout
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {loading && (
        <div className="loading-indicator">Loading admin data...</div>
      )}

      {/* Navigation Tabs - Updated to match customer dashboard */}
      <div className="admin-nav">
        <div className="nav-tabs">
          <button
            className={`nav-tab ${
              activeSection === "overview" ? "active" : ""
            }`}
            onClick={() => setActiveSection("overview")}
          >
            Overview
          </button>
          <button
            className={`nav-tab ${
              activeSection === "bookings" ? "active" : ""
            }`}
            onClick={() => setActiveSection("bookings")}
          >
            Bookings
          </button>
          <button
            className={`nav-tab ${activeSection === "users" ? "active" : ""}`}
            onClick={() => setActiveSection("users")}
          >
            Users
          </button>
          <button
            className={`nav-tab ${activeSection === "reviews" ? "active" : ""}`}
            onClick={() => setActiveSection("reviews")}
          >
            Reviews
          </button>
          <button
            className={`nav-tab ${activeSection === "reports" ? "active" : ""}`}
            onClick={() => setActiveSection("reports")}
          >
            Reports
          </button>
        </div>
      </div>

      {/* Content Sections */}
      {activeSection === "overview" && renderOverview()}
      {activeSection === "bookings" && renderBookings()}
      {activeSection === "users" && renderUsers()}
      {activeSection === "reviews" && renderReviews()}
      {activeSection === "reports" && <WeeklyBookingsReport />}
    </div>
  );
}

export default AdminDashboard;
