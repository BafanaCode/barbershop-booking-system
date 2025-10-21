// src/components/Dashboard.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import StoreLocator from "./StoreLocator";

function Dashboard({ userData, setActiveTab, navigate }) {
  const [upcomingBookings, setUpcomingBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showStoreLocator, setShowStoreLocator] = useState(false);
  const [stats, setStats] = useState({
    totalBookings: 0,
    preferredBarber: "None",
    memberSince: userData?.memberSince || new Date().toISOString(),
  });

  // Fetch user's upcoming bookings and calculate stats
  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      try {
        if (!isFirebaseAvailable || !auth?.currentUser) {
          // Use mock data when Firebase is unavailable or user is not authenticated
          const mockBookings = getMockData("bookings");
          setUpcomingBookings(mockBookings);

          // Calculate mock stats
          const mockUserData = getMockData("userData");
          setStats({
            totalBookings: mockUserData.totalBookings || 0,
            preferredBarber: mockUserData.preferredBarber || "None",
            memberSince: mockUserData.memberSince || new Date().toISOString(),
          });

          setLoading(false);
          return;
        }

        // Get user's bookings
        const bookingsQuery = query(
          collection(db, "bookings"),
          where("userId", "==", auth.currentUser.uid),
          where("date", ">=", new Date().toISOString().split("T")[0]),
          orderBy("date"),
          orderBy("time")
        );

        const querySnapshot = await getDocs(bookingsQuery);
        const bookings = [];
        const barberCounts = {};

        querySnapshot.forEach((doc) => {
          const booking = {
            id: doc.id,
            ...doc.data(),
          };
          bookings.push(booking);

          // Count barber occurrences for preferred barber calculation
          const barberName = booking.barber?.name;
          if (barberName) {
            barberCounts[barberName] = (barberCounts[barberName] || 0) + 1;
          }
        });

        setUpcomingBookings(bookings);

        // Calculate preferred barber (most frequently booked)
        let preferredBarber = "None";
        let maxCount = 0;

        for (const [barber, count] of Object.entries(barberCounts)) {
          if (count > maxCount) {
            maxCount = count;
            preferredBarber = barber;
          }
        }

        // Update stats
        setStats({
          totalBookings: bookings.length,
          preferredBarber: preferredBarber,
          memberSince: userData?.memberSince || new Date().toISOString(),
        });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setError("Failed to load your dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userData]);

  return (
    <div className="dashboard-section">
      {error && <div className="error-message">{error}</div>}
      {loading && (
        <div className="loading-indicator">Loading your dashboard...</div>
      )}

      <div className="welcome-card">
        <h2>
          Welcome back,{" "}
          {userData?.fullName ||
            auth.currentUser?.displayName ||
            "Valued Client"}
          !
        </h2>
        <p>Ready for your next fresh cut?</p>
        <div className="stats-grid">
          <div className="stat-card">
            <h3>{stats.totalBookings}</h3>
            <p>Total Bookings</p>
          </div>
          <div className="stat-card">
            <h3>{stats.preferredBarber}</h3>
            <p>Preferred Barber</p>
          </div>
          <div className="stat-card">
            <h3>
              {stats.memberSince
                ? new Date(stats.memberSince).getFullYear()
                : new Date().getFullYear()}
            </h3>
            <p>Member Since</p>
          </div>
        </div>
      </div>

      {/* Upcoming Appointments */}
      <div className="welcome-card">
        <h3 className="section-subtitle">Upcoming Appointments</h3>
        {upcomingBookings.length > 0 ? (
          <div className="appointments-list">
            {upcomingBookings.slice(0, 3).map((booking, index) => (
              <div key={booking.id || index} className="appointment-card">
                <div className="appointment-date">
                  <span className="date-number">
                    {new Date(booking.date).getDate()}
                  </span>
                  <span className="date-month">
                    {new Date(booking.date).toLocaleString("default", {
                      month: "short",
                    })}
                  </span>
                </div>
                <div className="appointment-details">
                  <h4>{booking.service?.name}</h4>
                  <p>
                    <span style={{ fontWeight: "bold" }}>Time:</span>{" "}
                    {booking.time} with {booking.barber?.name}
                  </p>
                  <span className={`appointment-status ${booking.status}`}>
                    {booking.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-appointments">
            <p>You don't have any upcoming appointments.</p>
          </div>
        )}
      </div>

      <div className="quick-actions">
        <h3 className="section-subtitle">Quick Actions</h3>
        <div className="action-buttons">
          <button
            className="action-btn"
            onClick={() => setActiveTab("booking")}
          >
            Book Appointment
          </button>
          <button
            className="action-btn"
            onClick={() => setActiveTab("services")}
          >
            View Prices
          </button>
          <button
            className="action-btn"
            onClick={() => setShowStoreLocator(true)}
          >
            Find Location
          </button>
          <button className="action-btn" onClick={() => navigate("/call-shop")}>
            Call Shop
          </button>
        </div>
      </div>

      {/* Store Locator Modal */}
      {showStoreLocator && (
        <StoreLocator onClose={() => setShowStoreLocator(false)} />
      )}
    </div>
  );
}

export default Dashboard;
