// src/components/ProfileTab.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  orderBy,
  limit,
} from "firebase/firestore";

function ProfileTab({
  userData: propUserData,
  setShowEditModal,
  setActiveTab,
}) {
  const [userData, setUserData] = useState(propUserData || {});
  const [userBookings, setUserBookings] = useState([]);
  const [userActivity, setUserActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch user data from Firestore
  useEffect(() => {
    const fetchUserData = async () => {
      setLoading(true);
      try {
        if (!isFirebaseAvailable || !auth?.currentUser) {
          // Use mock data when Firebase is unavailable or user is not authenticated
          const mockUserData = getMockData("userData");
          const mockBookings = getMockData("bookings");

          setUserData(mockUserData);
          setUserBookings(mockBookings.slice(0, 5)); // Limit to 5 recent bookings

          // Set mock activity data
          const activityData = [
            {
              type: "profile_update",
              date: mockUserData.lastUpdated || mockUserData.createdAt,
              description: "Updated profile information",
            },
            {
              type: "account_creation",
              date: mockUserData.createdAt,
              description: "Created account",
            },
            {
              type: "barber_preference",
              date: new Date().toISOString(),
              description: "Set preferred barber",
            },
            {
              type: "booking",
              date: new Date().toISOString(),
              description: "Made a booking",
            },
          ];
          setUserActivity(activityData);

          setLoading(false);
          return;
        }

        const user = auth.currentUser;
        if (!user) {
          setError("User not authenticated");
          setLoading(false);
          return;
        }

        // Get user document from Firestore
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userData = { id: userDocSnap.id, ...userDocSnap.data() };
          setUserData(userData);

          // Fetch user bookings
          const bookingsQuery = query(
            collection(db, "bookings"),
            where("userId", "==", user.uid),
            orderBy("createdAt", "desc"),
            limit(5)
          );
          const bookingsSnapshot = await getDocs(bookingsQuery);
          const bookingsData = bookingsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
          setUserBookings(bookingsData);

          // Fetch user activity (could be from a separate collection or derived from other data)
          const activityData = [
            {
              type: "profile_update",
              date: userData.lastUpdated || userData.createdAt,
              description: "Updated profile information",
            },
            {
              type: "account_creation",
              date: userData.createdAt,
              description: "Created account",
            },
          ];

          // Add preferred barber activity if it exists
          if (userData.preferredBarber) {
            activityData.push({
              type: "barber_preference",
              date: userData.lastUpdated || userData.createdAt,
              description: `Set ${userData.preferredBarber} as preferred barber`,
            });
          }

          // Add booking activities
          bookingsData.forEach((booking) => {
            activityData.push({
              type: "booking",
              date: booking.createdAt?.toDate() || new Date(),
              description: `Booked ${booking.serviceName} with ${booking.barberName}`,
            });
          });

          // Sort activities by date (newest first)
          activityData.sort((a, b) => new Date(b.date) - new Date(a.date));
          setUserActivity(activityData);
        } else {
          setError("User data not found");
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        setError("Failed to load user data");
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [propUserData]);

  const getInitials = (name) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("");
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Unknown";
    const dateObj =
      dateString instanceof Date ? dateString : new Date(dateString);
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getMembershipDuration = () => {
    if (!userData?.memberSince) return "New Member";

    const memberSince = new Date(userData.memberSince);
    const now = new Date();
    const diffTime = Math.abs(now - memberSince);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const diffYears = Math.floor(diffDays / 365);
    const diffMonths = Math.floor((diffDays % 365) / 30);

    if (diffYears > 0) {
      return diffMonths > 0
        ? `${diffYears} year${diffYears > 1 ? "s" : ""}, ${diffMonths} month${
            diffMonths > 1 ? "s" : ""
          }`
        : `${diffYears} year${diffYears > 1 ? "s" : ""}`;
    } else if (diffMonths > 0) {
      return `${diffMonths} month${diffMonths > 1 ? "s" : ""}`;
    } else {
      return diffDays > 1 ? `${diffDays} days` : "Today";
    }
  };

  const getMembershipLevel = () => {
    const bookings = userData?.totalBookings || 0;
    if (bookings >= 20) return { level: "Platinum", color: "#E5E4E2" };
    if (bookings >= 10) return { level: "Gold", color: "var(--primary-gold)" };
    if (bookings >= 5) return { level: "Silver", color: "#C0C0C0" };
    return { level: "Bronze", color: "#CD7F32" };
  };

  const membership = getMembershipLevel();

  return (
    <div className="profile-section">
      {loading ? (
        <div className="loading-indicator">Loading profile data...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <>
          <h2 className="section-title">Your Profile</h2>
          <div className="profile-grid">
            <div className="profile-card">
              <div className="profile-avatar">
                {getInitials(
                  userData?.fullName || auth.currentUser?.displayName
                )}
              </div>
              <h3 className="profile-name">
                {userData?.fullName ||
                  auth.currentUser?.displayName ||
                  "Unknown User"}
              </h3>
              <p className="profile-email">
                {userData?.email || auth.currentUser?.email}
              </p>

              {/* Membership Badge */}
              <div
                className="membership-badge"
                style={{
                  backgroundColor: membership.color,
                  color: "#fff",
                  padding: "8px 12px",
                  borderRadius: "4px",
                  display: "inline-block",
                  fontWeight: "bold",
                  margin: "10px 0",
                }}
              >
                <span className="membership-level">
                  {membership.level} Member
                </span>
              </div>

              {/* Quick Stats */}
              <div className="profile-stats">
                <div className="profile-stat">
                  <span className="stat-number">
                    {userData?.totalBookings || 0}
                  </span>
                  <span className="stat-label">Visits</span>
                </div>
                <div className="profile-stat">
                  <span className="stat-number">{getMembershipDuration()}</span>
                  <span className="stat-label">Member</span>
                </div>
              </div>
            </div>

            <div className="profile-info">
              <h3 className="section-subtitle">Account Information</h3>

              <div className="info-section">
                <h4 className="subsection-title">Personal Details</h4>
                <div className="info-item">
                  <strong>Full Name:</strong>
                  <span>{userData?.fullName || "Not provided"}</span>
                </div>
                <div className="info-item">
                  <strong>Email:</strong>
                  <span>{userData?.email || auth.currentUser?.email}</span>
                </div>
                <div className="info-item">
                  <strong>Phone:</strong>
                  <span>{userData?.phone || "Not provided"}</span>
                </div>
              </div>

              <div className="info-section">
                <h4 className="subsection-title">Preferences</h4>
                <div className="info-item">
                  <strong>Preferred Barber:</strong>
                  <span>{userData?.preferredBarber || "None selected"}</span>
                </div>
              </div>

              <div className="info-section">
                <h4 className="subsection-title">Membership</h4>
                <div className="info-item">
                  <strong>Total Bookings:</strong>
                  <span>{userData?.totalBookings || 0}</span>
                </div>
                <div className="info-item">
                  <strong>Member Since:</strong>
                  <span>{formatDate(userData?.memberSince)}</span>
                </div>
                <div className="info-item">
                  <strong>Account Created:</strong>
                  <span>{formatDate(userData?.createdAt)}</span>
                </div>
                <div className="info-item">
                  <strong>Last Updated:</strong>
                  <span>{formatDate(userData?.updatedAt) || "Never"}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="profile-actions">
                <button
                  className="edit-profile-btn"
                  onClick={() => setShowEditModal(true)}
                >
                  Edit Profile
                </button>
                <button className="secondary-btn">Change Email</button>
                <button className="secondary-btn">Privacy Settings</button>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="recent-activity">
            <h3 className="section-subtitle">Recent Activity</h3>
            {userActivity.length > 0 ? (
              <div className="activity-list">
                {userActivity.map((activity, index) => (
                  <div className="activity-item" key={index}>
                    <div
                      className="activity-icon"
                      style={{
                        backgroundColor: "#f0f0f0",
                        width: "30px",
                        height: "30px",
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: "10px",
                      }}
                    >
                      <span style={{ fontWeight: "bold", fontSize: "12px" }}>
                        {activity.type === "profile_update" && "UP"}
                        {activity.type === "account_creation" && "AC"}
                        {activity.type === "barber_preference" && "BP"}
                        {activity.type === "booking" && "BK"}
                      </span>
                    </div>
                    <div className="activity-details">
                      <p className="activity-title">{activity.description}</p>
                      <p className="activity-date">
                        {formatDate(activity.date)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-activity">No recent activity found.</p>
            )}
          </div>

          {/* Recent Bookings */}
          <div className="recent-bookings">
            <h3 className="section-subtitle">Recent Bookings</h3>
            {userBookings.length > 0 ? (
              <div className="bookings-list">
                {userBookings.map((booking, index) => (
                  <div className="booking-item" key={index}>
                    <div className="booking-service">{booking.serviceName}</div>
                    <div className="booking-details">
                      <p>
                        <strong>Barber:</strong> {booking.barberName}
                      </p>
                      <p>
                        <strong>Date:</strong>{" "}
                        {formatDate(
                          booking.date?.toDate
                            ? booking.date.toDate()
                            : booking.date
                        )}
                      </p>
                      <p>
                        <strong>Time:</strong> {booking.time}
                      </p>
                      <p>
                        <strong>Status:</strong>{" "}
                        <span
                          className={`status-${booking.status?.toLowerCase()}`}
                        >
                          {booking.status}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-bookings">
                No bookings found.{" "}
                <button
                  onClick={() => setActiveTab("booking")}
                  className="book-now-btn"
                  style={{ marginLeft: "10px" }}
                >
                  Book Now
                </button>
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default ProfileTab;
