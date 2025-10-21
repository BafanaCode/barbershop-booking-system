import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { db, isFirebaseAvailable } from "../firebase";
import { collection, addDoc } from "firebase/firestore";

function CallShop() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    preferredTime: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(null);

  // Store information
  const storeInfo = {
    phone: "+27 53 123 4567",
    email: "info@barberzshop.co.za",
    whatsapp: "+27 53 123 4567",
    hours: {
      weekdays: "9:00 AM - 7:00 PM",
      saturday: "8:00 AM - 6:00 PM",
      sunday: "10:00 AM - 4:00 PM",
    },
    address: "Kimberley, Northern Cape, South Africa",
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCallbackSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage("");
    setSubmitSuccess(null);

    try {
      if (isFirebaseAvailable && db) {
        await addDoc(collection(db, "callbackRequests"), {
          ...formData,
          requestDate: new Date().toISOString(),
          status: "pending",
        });
        setSubmitSuccess(true);
        setSubmitMessage(
          "Callback request submitted successfully! We'll contact you soon."
        );
      } else {
        console.log("Callback request (placeholder):", formData);
        setSubmitSuccess(true);
        setSubmitMessage(
          "Callback request submitted successfully! (Demo mode - Firebase not connected)"
        );
      }

      setFormData({ name: "", phone: "", preferredTime: "" });
    } catch (error) {
      console.error("Error submitting callback request:", error);
      setSubmitSuccess(false);
      setSubmitMessage(
        "Error submitting request. Please try again or call us directly."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDirectCall = () => {
    window.location.href = `tel:${storeInfo.phone}`;
  };

  const handleWhatsApp = () => {
    const message = encodeURIComponent(
      "Hi! I'd like to book an appointment at BarberZ."
    );
    window.open(
      `https://wa.me/${storeInfo.whatsapp.replace(
        /[^0-9]/g,
        ""
      )}?text=${message}`,
      "_blank"
    );
  };

  return (
    <div className="home-wrapper">
      <div className="home-main contact-container">
        {/* Header Section */}
        <div className="auth-card contact-header">
          <button onClick={() => navigate("/home")} className="logout-btn">
            Back to Dashboard
          </button>
          <h1 className="auth-title">Contact BarberZ</h1>
          <p className="contact-subtitle">
            Get in touch with us for appointments, questions, or feedback. We're
            here to help!
          </p>
        </div>

        {/* Formal grid layout */}
        <div className="contact-grid">
          {/* Left Column - Direct Call & Callback Form */}
          <div className="column left-column">
            {/* Direct Call Section */}
            <div className="auth-card card-section">
              <h2 className="auth-title section-title">Call Us Now</h2>
              <p className="section-description">
                Speak directly with our team for immediate assistance
              </p>
              <button
                onClick={handleDirectCall}
                className="btn-primary section-button"
              >
                Call {storeInfo.phone}
              </button>
            </div>

            {/* Callback Request Form */}
            <div className="auth-card card-section">
              <div className="section-header">
                <h2 className="auth-title section-title">Request a Callback</h2>
                <p className="section-description">
                  Can't call right now? We'll call you back at your preferred
                  time
                </p>
              </div>

              {submitMessage && (
                <div
                  className={
                    submitSuccess ? "success-message" : "error-message"
                  }
                  style={{ marginBottom: "1rem", textAlign: "center" }}
                >
                  {submitMessage}
                </div>
              )}

              <form onSubmit={handleCallbackSubmit} className="form-vertical">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="form-input"
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    className="form-input"
                    placeholder="e.g., +27 12 345 6789"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Preferred Time *</label>
                  <select
                    name="preferredTime"
                    value={formData.preferredTime}
                    onChange={handleInputChange}
                    required
                    className="form-input"
                  >
                    <option value="">Select preferred time</option>
                    <option value="Morning (9AM-12PM)">
                      Morning (9AM-12PM)
                    </option>
                    <option value="Afternoon (12PM-5PM)">
                      Afternoon (12PM-5PM)
                    </option>
                    <option value="Evening (5PM-7PM)">Evening (5PM-7PM)</option>
                    <option value="ASAP">As soon as possible</option>
                  </select>
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary"
                    style={{ opacity: isSubmitting ? 0.7 : 1 }}
                  >
                    {isSubmitting ? "Submitting..." : "Request Callback"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column - Store Info & Contact Options */}
          <div className="column right-column">
            {/* Store Information Card */}
            <div className="auth-card card-section">
              <h2 className="auth-title section-title">Store Information</h2>
              <div className="info-list">
                <div className="info-item">
                  <div>
                    <p className="info-label">Phone</p>
                    <p className="info-value">{storeInfo.phone}</p>
                  </div>
                </div>

                <div className="info-item">
                  <div>
                    <p className="info-label">Email</p>
                    <a href={`mailto:${storeInfo.email}`} className="info-link">
                      {storeInfo.email}
                    </a>
                  </div>
                </div>

                <div className="info-item">
                  <div>
                    <p className="info-label">WhatsApp</p>
                    <button
                      onClick={handleWhatsApp}
                      className="info-link-button"
                    >
                      {storeInfo.whatsapp}
                    </button>
                  </div>
                </div>

                <div className="info-item">
                  <div>
                    <p className="info-label">Location</p>
                    <p className="info-value">{storeInfo.address}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Store Hours Card */}
            <div className="auth-card card-section">
              <h2 className="auth-title section-title">Store Hours</h2>
              <div className="hours-list">
                <div className="hours-item">
                  <span className="hours-label">Monday - Friday</span>
                  <span className="hours-value">
                    {storeInfo.hours.weekdays}
                  </span>
                </div>
                <div className="hours-item">
                  <span className="hours-label">Saturday</span>
                  <span className="hours-value">
                    {storeInfo.hours.saturday}
                  </span>
                </div>
                <div className="hours-item">
                  <span className="hours-label">Sunday</span>
                  <span className="hours-value">{storeInfo.hours.sunday}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions Card */}
            <div className="auth-card card-section">
              <h2 className="auth-title section-title">Quick Actions</h2>
              <div className="actions-stack">
                <button
                  onClick={handleWhatsApp}
                  className="btn-primary"
                  style={{ background: "#25D366" }}
                >
                  Chat on WhatsApp
                </button>

                <button
                  onClick={() => navigate("/home")}
                  className="btn-primary"
                >
                  Book Appointment
                </button>

                <button
                  onClick={() => navigate("/home")}
                  className="logout-btn"
                >
                  Find Location
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Scoped layout styles: formal, consistent, responsive */}
        <style jsx>{`
          .contact-container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
          }
          .contact-header {
            text-align: center;
            max-width: 800px;
            margin: 0 auto 1.5rem auto;
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
            align-items: center;
          }
          .contact-subtitle {
            color: var(--text-muted);
            font-size: 1.05rem;
          }
          .contact-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 1.25rem;
            justify-items: center;
            align-items: start;
          }
          .column {
            display: flex;
            flex-direction: column;
            gap: 1.25rem;
            align-items: stretch;
            width: 100%;
            max-width: 760px;
          }
          .card-section {
            width: 100%;
            padding: 1.25rem;
          }
          .section-header {
            text-align: center;
            margin-bottom: 1rem;
          }
          .section-title {
            font-size: 1.6rem;
            margin-bottom: 0.5rem;
          }
          .section-description {
            color: var(--text-muted);
            font-size: 1.05rem;
          }
          .section-button {
            font-size: 1.1rem;
            padding: 1rem 2rem;
          }

          /* Info list styling */
          .info-list {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
          }
          .info-item {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding: 0.75rem;
            background: #2a2a2a;
            border-radius: 10px;
          }
          .info-label {
            margin: 0;
            font-weight: bold;
            color: var(--text-light);
          }
          .info-value {
            margin: 0;
            color: var(--text-muted);
          }
          .info-link {
            margin: 0;
            color: var(--primary-gold);
            text-decoration: none;
          }
          .info-link-button {
            margin: 0;
            color: var(--primary-gold);
            background: none;
            border: none;
            cursor: pointer;
            text-decoration: underline;
            padding: 0;
            font: inherit;
          }

          /* Hours list styling */
          .hours-list {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
          }
          .hours-item {
            display: flex;
            justify-content: space-between;
            padding: 0.75rem;
            background: #2a2a2a;
            border-radius: 10px;
          }
          .hours-label {
            font-weight: bold;
            color: var(--text-light);
          }
          .hours-value {
            color: var(--text-muted);
          }

          /* Form alignment */
          .form-vertical {
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }
          .form-label {
            display: block;
            margin-bottom: 0.5rem;
            color: var(--text-light);
            font-weight: bold;
          }
          .form-actions {
            margin-top: 0.5rem;
            display: flex;
            justify-content: center;
          }

          /* Actions stack */
          .actions-stack {
            display: flex;
            flex-direction: column;
            gap: 0.75rem;
          }

          /* Responsive adjustments */
          @media (max-width: 1024px) {
            .contact-grid {
              grid-template-columns: 1fr;
            }
            .column {
              max-width: 800px;
              margin: 0 auto;
            }
          }
          @media (max-width: 768px) {
            .contact-container {
              padding: 1rem;
            }
            .contact-header {
              margin-bottom: 1rem;
            }
            .section-title {
              font-size: 1.4rem;
            }
            .section-button {
              width: 100%;
            }
          }
        `}</style>
      </div>
    </div>
  );
}

export default CallShop;
