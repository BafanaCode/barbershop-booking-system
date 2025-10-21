// src/components/BarberDashboard.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  doc,
  updateDoc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { getCurrentUserWithRole, logout } from "../utils/auth";

function BarberDashboard() {
  const navigate = useNavigate();
  const [barberBookings, setBarberBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentBarber, setCurrentBarber] = useState(null);
  const [stats, setStats] = useState({
    todayBookings: 0,
    weekBookings: 0,
    totalEarnings: 0,
  });

  // Get current barber info with role verification
  useEffect(() => {
    const initializeBarber = async () => {
      try {
        if (!isFirebaseAvailable) {
          // Mock barber from localStorage
          const mockBarber = JSON.parse(
            localStorage.getItem("currentBarber") || "{}"
          );
          if (mockBarber.id) {
            setCurrentBarber(mockBarber);
          } else {
            navigate("/barber-login");
          }
        } else {
          // Get authenticated user with role verification
          const userWithRole = await getCurrentUserWithRole();
          if (userWithRole && userWithRole.role === "barber") {
            setCurrentBarber({
              id: userWithRole.uid,
              name:
                userWithRole.fullName ||
                userWithRole.displayName ||
                userWithRole.email,
              email: userWithRole.email,
            });
          } else {
            // User is not a barber or not authenticated
            navigate("/barber-login");
          }
        }
      } catch (error) {
        console.error("Error initializing barber:", error);
        navigate("/barber-login");
      }
    };

    initializeBarber();
  }, [navigate]);

  // Fetch barber's bookings
  useEffect(() => {
    const fetchBarberBookings = async () => {
      if (!currentBarber) return;

      setLoading(true);
      try {
        if (!isFirebaseAvailable) {
          // Use mock data
          const mockBookings = getMockData("bookings");
          const barberBookings = mockBookings.filter(
            (booking) =>
              booking.barber?.id === currentBarber.id ||
              booking.barber?.name === currentBarber.name
          );
          setBarberBookings(barberBookings);

          // Calculate mock stats
          const today = new Date().toISOString().split("T")[0];
          const todayBookings = barberBookings.filter(
            (b) => b.date === today
          ).length;
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() - 7);
          const weekBookings = barberBookings.filter(
            (b) => new Date(b.date) >= weekStart
          ).length;

          setStats({
            todayBookings,
            weekBookings,
            totalEarnings: barberBookings.length * 45, // Mock earnings
          });
        } else {
          // Firebase query - improved to handle different barber ID formats
          const bookingsQuery = query(
            collection(db, "bookings"),
            where("barberId", "==", currentBarber.id),
            orderBy("date", "desc"),
            orderBy("time", "desc")
          );

          let querySnapshot;
          try {
            querySnapshot = await getDocs(bookingsQuery);
          } catch (firestoreError) {
            // Fallback query if barberId field doesn't exist
            console.log("Trying alternative query...");
            const alternativeQuery = query(
              collection(db, "bookings"),
              where("barber.id", "==", currentBarber.id),
              orderBy("date", "desc")
            );
            querySnapshot = await getDocs(alternativeQuery);
          }

          const bookings = [];
          querySnapshot.forEach((doc) => {
            bookings.push({
              id: doc.id,
              ...doc.data(),
            });
          });

          setBarberBookings(bookings);

          // Calculate real stats
          const today = new Date().toISOString().split("T")[0];
          const todayBookings = bookings.filter((b) => b.date === today).length;
          const weekStart = new Date();
          weekStart.setDate(weekStart.getDate() - 7);
          const weekBookings = bookings.filter(
            (b) => new Date(b.date) >= weekStart
          ).length;

          setStats({
            todayBookings,
            weekBookings,
            totalEarnings: bookings.reduce((sum, b) => {
              const price = b.service?.price;
              const numericPrice =
                typeof price === "string"
                  ? parseInt(price.replace("R", ""))
                  : price || 0;
              return sum + numericPrice;
            }, 0),
          });
        }
      } catch (error) {
        console.error("Error fetching barber bookings:", error);
        setError("Failed to load booking data.");
      } finally {
        setLoading(false);
      }
    };

    fetchBarberBookings();
  }, [currentBarber]);

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      if (!isFirebaseAvailable) {
        // Update mock data
        setBarberBookings((prev) =>
          prev.map((booking) =>
            booking.id === bookingId
              ? { ...booking, status: newStatus }
              : booking
          )
        );
      } else {
        // Update Firebase
        await updateDoc(doc(db, "bookings", bookingId), {
          status: newStatus,
          updatedAt: new Date().toISOString(),
        });

        // Update local state
        setBarberBookings((prev) =>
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

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/barber-login");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  if (!currentBarber) {
    return <div className="loading-indicator">Loading...</div>;
  }

  return (
    <div
      className="dashboard-section barber-dashboard"
      style={{
        backgroundImage: "url('/images/image2.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        minHeight: "100vh",
      }}
    >
      {/* Header */}
      <div className="barber-header">
        <div className="barber-info">
          <h1>Welcome, {currentBarber.name}!</h1>
          <p>Barber Dashboard</p>
        </div>
        <button onClick={handleLogout} className="btn-secondary">
          Logout
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}
      {loading && (
        <div className="loading-indicator">Loading your bookings...</div>
      )}

      {/* Stats Cards */}
      <div className="welcome-card">
        <h2>Today's Overview</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <h3>{stats.todayBookings}</h3>
            <p>Today's Bookings</p>
          </div>
          <div className="stat-card">
            <h3>{stats.weekBookings}</h3>
            <p>This Week</p>
          </div>
          <div className="stat-card">
            <h3>R{stats.totalEarnings}</h3>
            <p>Total Earnings</p>
          </div>
        </div>
      </div>

      {/* Bookings List */}
      <div className="upcoming-appointments">
        <h3 className="section-subtitle">Your Bookings</h3>
        {barberBookings.length > 0 ? (
          <div className="bookings-list">
            {barberBookings.map((booking) => (
              <div key={booking.id} className="booking-card">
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
                    {booking.customerName ||
                      booking.customerEmail ||
                      booking.userId}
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
                    <div className="status-buttons">
                      <button
                        onClick={() =>
                          handleStatusUpdate(booking.id, "confirmed")
                        }
                        className="btn-small btn-success"
                        disabled={booking.status === "confirmed"}
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() =>
                          handleStatusUpdate(booking.id, "completed")
                        }
                        className="btn-small btn-primary"
                        disabled={booking.status === "completed"}
                      >
                        Complete
                      </button>
                      <button
                        onClick={() =>
                          handleStatusUpdate(booking.id, "cancelled")
                        }
                        className="btn-small btn-danger"
                        disabled={booking.status === "cancelled"}
                      >
                        Cancel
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
}

export default BarberDashboard;
