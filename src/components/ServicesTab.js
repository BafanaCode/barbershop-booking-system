// src/components/ServicesTab.js
import React, { useState, useEffect } from "react";
import { db, isFirebaseAvailable, getMockData } from "../firebase";
import {
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

function ServicesTab({
  services: propServices,
  barbers: propBarbers,
  setActiveTab,
}) {
  const [selectedService, setSelectedService] = useState(null);
  const [services, setServices] = useState(propServices || []);
  const [barbers, setBarbers] = useState(propBarbers || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch services and barbers from Firestore or use mock data
  useEffect(() => {
    const fetchServicesAndBarbers = async () => {
      setLoading(true);
      try {
        if (!isFirebaseAvailable) {
          // Use mock data when Firebase is unavailable
          setServices(getMockData("services"));
          setBarbers(getMockData("barbers"));
          setLoading(false);
          return;
        }

        // Check if services collection exists, if not create it with initial data
        const servicesSnapshot = await getDocs(collection(db, "services"));
        let servicesData = [];

        if (servicesSnapshot.empty && propServices) {
          // Create services collection with initial data
          for (const service of propServices) {
            await addDoc(collection(db, "services"), {
              ...service,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          servicesData = propServices;
        } else {
          // Get services from Firestore
          servicesData = servicesSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
        }

        // Check if barbers collection exists, if not create it with initial data
        const barbersSnapshot = await getDocs(collection(db, "barbers"));
        let barbersData = [];

        if (barbersSnapshot.empty && propBarbers) {
          // Create barbers collection with initial data
          for (const barber of propBarbers) {
            await addDoc(collection(db, "barbers"), {
              ...barber,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          barbersData = propBarbers;
        } else {
          // Get barbers from Firestore
          barbersData = barbersSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));
        }

        // Use prop services if available, otherwise use Firebase data
        setServices(propServices && propServices.length > 0 ? propServices : servicesData);
        setBarbers(propBarbers && propBarbers.length > 0 ? propBarbers : barbersData);
      } catch (error) {
        console.error("Error fetching services and barbers:", error);
        setError("Failed to load services and barbers.");
        // Fallback to props if Firestore fetch fails
        setServices(propServices || []);
        setBarbers(propBarbers || []);
      } finally {
        setLoading(false);
      }
    };

    fetchServicesAndBarbers();
  }, [propServices, propBarbers]);

  const handleSelectService = (service) => {
    setSelectedService(service);
    // Save selected service to localStorage for persistence
    localStorage.setItem("selectedService", JSON.stringify(service));
  };

  const handleBookNow = () => {
    if (selectedService) {
      // Store the selected service in localStorage for the booking system
      localStorage.setItem('selectedService', JSON.stringify(selectedService));
      // Switch to booking tab
      setActiveTab('booking');
    }
  };

  const handleViewBookings = () => {
    // Navigate to booking tab to view existing bookings
    setActiveTab('booking');
  };
  return (
    <div className="services-section">
      <h2 className="section-title">Our Services</h2>

      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading-indicator">Loading services...</div>
      ) : (
        <>
          <div className="services-grid">
            {services.map((service, index) => (
              <div
                key={index}
                className={`service-card ${
                  selectedService?.name === service.name ? "selected" : ""
                }`}
              >
                <div className="service-icon-large">
                  <img
                    src={service.icon}
                    alt={service.name}
                    style={{
                      width: "50px",
                      height: "50px",
                      objectFit: "cover",
                      borderRadius: "8px",
                    }}
                  />
                </div>
                <h3>{service.name}</h3>
                <p className="service-price">{service.price}</p>
                <p className="service-duration">{service.duration}</p>
                <button
                  className="select-service-btn"
                  onClick={() => handleSelectService(service)}
                >
                  {selectedService?.name === service.name
                    ? "Selected"
                    : "Select"}
                </button>
              </div>
            ))}
          </div>

          {selectedService && (
            <div className="quick-book-section">
              <div className="quick-book-card">
                <h3>Ready to Book?</h3>
                <p>
                  You've selected: <strong>{selectedService.name}</strong> for{" "}
                  <strong>{selectedService.price}</strong>
                </p>
                <button className="book-now-btn" onClick={handleBookNow}>
                  Book This Service Now
                </button>
              </div>
            </div>
          )}

          <div className="barbers-section">
            <h3 className="section-subtitle">Our Expert Barbers</h3>
            <div className="barbers-grid">
              {barbers.map((barber, index) => (
                <div key={index} className="barber-card">
                  <div className="barber-image">
                    <img src={barber.image} alt={barber.name} />
                  </div>
                  <h4>{barber.name}</h4>
                  <p>{barber.specialty}</p>
                  <p>{barber.experience} years experience</p>
                </div>
              ))}
            </div>
          </div>

          <div className="packages-section">
            <h3 className="section-subtitle">Popular Packages</h3>
            <div className="packages-grid">
              <div className="package-card">
                <h4>Classic Package</h4>
                <p className="price">R45</p> {/* Changed from R35 to R45 */}
                <ul>
                  <li>Haircut</li>
                  <li>Beard Trim</li>
                  <li>Hot Towel</li>
                </ul>
                <button
                  onClick={() =>
                    handleSelectService({
                      name: "Classic Package",
                      price: "R45",
                      duration: "30 min",
                    })
                  }
                >
                  Choose Package
                </button>
              </div>
              <div className="package-card featured">
                <div className="featured-badge">Most Popular</div>
                <h4>Premium Package</h4>
                <p className="price">R75</p> {/* Changed from R60 to R75 */}
                <ul>
                  <li>Haircut</li>
                  <li>Beard Trim</li>
                  <li>Hot Shave</li>
                  <li>Styling</li>
                </ul>
                <button
                  onClick={() =>
                    handleSelectService({
                      name: "Premium Package",
                      price: "R75",
                      duration: "45 min",
                    })
                  }
                >
                  Choose Package
                </button>
              </div>
              <div className="package-card">
                <h4>Luxury Package</h4>
                <p className="price">R120</p> {/* Changed from R90 to R120 */}
                <ul>
                  <li>Full Package</li>
                  <li>Hair Wash</li>
                  <li>Premium Styling</li>
                  <li>Scalp Treatment</li>
                </ul>
                <button
                  onClick={() =>
                    handleSelectService({
                      name: "Luxury Package",
                      price: "R120", // Update this too
                      duration: "60 min",
                    })
                  }
                >
                  Choose Package
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ServicesTab;
