// src/components/BookingSystem.js
import React, { useState, useEffect } from "react";
import { auth, db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";

function BookingSystem({ services, barbers, timeSlots }) {
  const [selectedService, setSelectedService] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState(null);
  const [userBookings, setUserBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleServiceSelect = (service) => {
    setSelectedService(service);
  };

  const handleBarberSelect = (barber) => {
    setSelectedBarber(barber);
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
  };

  // Fetch user's bookings when component mounts
  useEffect(() => {
    const fetchUserBookings = async () => {
      setLoading(true);
      try {
        if (!isFirebaseAvailable || !auth?.currentUser) {
          // Use mock data when Firebase is unavailable or user is not authenticated
          const mockBookings = getMockData("bookings");
          setUserBookings(mockBookings);
          setLoading(false);
          return;
        }

        const q = query(
          collection(db, "bookings"),
          where("userId", "==", auth.currentUser.uid)
        );

        const querySnapshot = await getDocs(q);
        const bookings = [];

        querySnapshot.forEach((doc) => {
          bookings.push({
            id: doc.id,
            ...doc.data(),
          });
        });

        setUserBookings(bookings);
      } catch (error) {
        console.error("Error fetching bookings:", error);
        setError("Failed to load your bookings. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserBookings();
  }, []);

  const handleConfirmBooking = async () => {
    if (!selectedService || !selectedBarber || !selectedDate || !selectedTime) {
      setError(
        "Please select a service, barber, date, and time before booking."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Check if user is authenticated
      if (!auth.currentUser) {
        setError("You must be logged in to book an appointment");
        return;
      }

      // Check for duplicate bookings
      const existingBooking = userBookings.find(
        (booking) =>
          booking.date === selectedDate && booking.time === selectedTime
      );

      if (existingBooking) {
        setError(
          "You already have a booking at this time. Please select a different time."
        );
        return;
      }

      // Create booking object
      const bookingDetails = {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        userName: auth.currentUser.displayName,
        service: {
          name: selectedService.name,
          price: selectedService.price,
          duration: selectedService.duration,
        },
        barber: {
          name: selectedBarber.name,
          specialty: selectedBarber.specialty,
        },
        date: selectedDate,
        time: selectedTime,
        status: "pending",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Save to Firestore
      const docRef = await addDoc(collection(db, "bookings"), bookingDetails);

      // Update user's bookings list
      setUserBookings([...userBookings, { id: docRef.id, ...bookingDetails }]);

      // Show success message
      setBookingSuccess(true);

      // Reset form after 3 seconds
      setTimeout(() => {
        setSelectedService(null);
        setSelectedBarber(null);
        setSelectedDate("");
        setSelectedTime(null);
        setBookingSuccess(false);
      }, 3000);
    } catch (error) {
      console.error("Error creating booking:", error);
      setError("Failed to create booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="booking-section">
      <h2>Book Your Appointment</h2>

      {/* Error and Success Messages */}
      {error && <div className="error-message">{error}</div>}
      {bookingSuccess && (
        <div className="success-message">
          Booking confirmed! Your appointment has been scheduled.
        </div>
      )}

      {loading && <div className="loading-indicator">Processing...</div>}

      <div className="booking-grid">
        <div className="booking-card">
          <h3>Choose Service</h3>
          <div className="service-options">
            {services.slice(0, 4).map((service, index) => (
              <div
                key={index}
                className={`service-option ${
                  selectedService?.name === service.name ? "selected" : ""
                }`}
                onClick={() => handleServiceSelect(service)}
              >
                <span className="service-icon">
                  <img
                    src={service.icon}
                    alt={service.name}
                    style={{
                      width: "30px",
                      height: "30px",
                      objectFit: "cover",
                      borderRadius: "4px",
                    }}
                  />
                </span>
                <div className="service-info">
                  <h4>{service.name}</h4>
                  <p>
                    {service.price} • {service.duration}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {selectedService && (
            <div className="selection-indicator">
              <span style={{ marginRight: "5px" }}>
                <img
                  src="/images/image8.jpg"
                  alt="check"
                  style={{ width: "15px", height: "15px" }}
                />
              </span>
              Selected: {selectedService.name}
            </div>
          )}
        </div>

        <div className="booking-card">
          <h3>Select Barber</h3>
          <div className="barber-options">
            {barbers.slice(0, 3).map((barber, index) => (
              <div
                key={index}
                className={`barber-option ${
                  selectedBarber?.name === barber.name ? "selected" : ""
                }`}
                onClick={() => handleBarberSelect(barber)}
              >
                <div className="barber-avatar">
                  {barber.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <div className="barber-info">
                  <h4>{barber.name}</h4>
                  <p>
                    <img
                      src="/images/image7.jpg"
                      alt="rating"
                      style={{
                        width: "15px",
                        height: "15px",
                        marginRight: "5px",
                      }}
                    />{" "}
                    {barber.rating} • {barber.experience}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {selectedBarber && (
            <div className="selection-indicator">
              <span style={{ marginRight: "5px" }}>
                <img
                  src="/images/image8.jpg"
                  alt="check"
                  style={{ width: "15px", height: "15px" }}
                />
              </span>
              Selected: {selectedBarber.name}
            </div>
          )}
        </div>

        <div className="booking-card">
          <h3>Pick Time</h3>
          <div className="date-picker">
            <input
              type="date"
              className="date-input"
              min={new Date().toISOString().split("T")[0]}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
          <div className="time-slots">
            {timeSlots.slice(0, 6).map((time, index) => (
              <button
                key={index}
                className={`time-slot ${
                  selectedTime === time ? "selected" : ""
                }`}
                onClick={() => handleTimeSelect(time)}
              >
                {time}
              </button>
            ))}
          </div>
          {selectedDate && (
            <div className="selection-indicator">
              <span style={{ marginRight: "5px" }}>
                <img
                  src="/images/image9.avif"
                  alt="calendar"
                  style={{ width: "15px", height: "15px" }}
                />
              </span>
              Date: {new Date(selectedDate).toLocaleDateString()}
            </div>
          )}
          {selectedTime && (
            <div className="selection-indicator">
              <span style={{ marginRight: "5px" }}>
                <img
                  src="/images/image10.jpg"
                  alt="clock"
                  style={{ width: "15px", height: "15px" }}
                />
              </span>
              Time: {selectedTime}
            </div>
          )}
          <button
            className="confirm-booking-btn"
            onClick={handleConfirmBooking}
          >
            Confirm Booking
          </button>
        </div>
      </div>

      {/* Booking Summary */}
      {(selectedService || selectedBarber || selectedDate || selectedTime) && (
        <div className="booking-summary">
          <h3>Booking Summary</h3>
          <div className="summary-content">
            <p>
              <strong>Service:</strong>{" "}
              {selectedService
                ? `${selectedService.name} (${selectedService.price})`
                : "Not selected"}
            </p>
            <p>
              <strong>Barber:</strong>{" "}
              {selectedBarber ? selectedBarber.name : "Not selected"}
            </p>
            <p>
              <strong>Date:</strong>{" "}
              {selectedDate
                ? new Date(selectedDate).toLocaleDateString()
                : "Not selected"}
            </p>
            <p>
              <strong>Time:</strong> {selectedTime || "Not selected"}
            </p>
            <p>
              <strong>Duration:</strong>{" "}
              {selectedService ? selectedService.duration : "N/A"}
            </p>
          </div>
        </div>
      )}

      {/* User's Existing Bookings */}
      {userBookings.length > 0 && (
        <div className="user-bookings">
          <h3>Your Upcoming Appointments</h3>
          <div className="bookings-list">
            {userBookings.map((booking, index) => (
              <div key={booking.id || index} className="booking-item">
                <div className="booking-item-header">
                  <h4>{booking.service?.name}</h4>
                  <span className={`booking-status R{booking.status}`}>
                    {booking.status}
                  </span>
                </div>
                <div className="booking-item-details">
                  <p>
                    <strong>Date:</strong>{" "}
                    {booking.date
                      ? new Date(booking.date).toLocaleDateString()
                      : "Unknown"}
                  </p>
                  <p>
                    <strong>Time:</strong> {booking.time}
                  </p>
                  <p>
                    <strong>Barber:</strong> {booking.barber?.name}
                  </p>
                  <p>
                    <strong>Price:</strong> {booking.service?.price}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingSystem;
