// src/components/EditProfile.js
import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase";
import { doc, updateDoc } from "firebase/firestore";
import { updateProfile, updatePassword } from "firebase/auth";

function EditProfile({ userData, setUserData, showModal, setShowModal }) {
  const [activeEditTab, setActiveEditTab] = useState('profile');
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    preferredBarber: ""
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Available barbers list
  const barbers = [
    { name: "Mike Johnson", specialty: "Classic Cuts", rating: 4.9, experience: "8 years" },
    { name: "Alex Rodriguez", specialty: "Modern Styles", rating: 4.8, experience: "6 years" },
    { name: "David Chen", specialty: "Beard Expert", rating: 4.9, experience: "10 years" },
    { name: "Marcus Williams", specialty: "Fade Master", rating: 4.7, experience: "5 years" }
  ];

  // Pre-populate form when userData changes
  useEffect(() => {
    if (userData) {
      setEditForm({
        fullName: userData.fullName || "",
        phone: userData.phone || "",
        preferredBarber: userData.preferredBarber || ""
      });
    }
  }, [userData]);

  // Reset form and errors when modal closes
  useEffect(() => {
    if (!showModal) {
      setActiveEditTab('profile');
      setError("");
      setSuccess("");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: ""
      });
    }
  }, [showModal]);

  const handleEditFormChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  const handlePasswordFormChange = (e) => {
    setPasswordForm({
      ...passwordForm,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Validate required fields
      if (!editForm.fullName.trim()) {
        setError("Full name is required");
        setLoading(false);
        return;
      }

      // Phone validation
      if (editForm.phone && editForm.phone.trim()) {
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        if (!phoneRegex.test(editForm.phone.replace(/\s/g, ''))) {
          setError("Please enter a valid phone number");
          setLoading(false);
          return;
        }
      }

      // Update Firebase Auth display name
      if (editForm.fullName !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, {
          displayName: editForm.fullName
        });
      }

      // Update Firestore document
      await updateDoc(doc(db, "users", auth.currentUser.uid), {
        fullName: editForm.fullName,
        phone: editForm.phone,
        preferredBarber: editForm.preferredBarber,
        updatedAt: new Date().toISOString()
      });

      // Update parent component's userData state
      setUserData(prev => ({
        ...prev,
        fullName: editForm.fullName,
        phone: editForm.phone,
        preferredBarber: editForm.preferredBarber
      }));

      setSuccess("Profile updated successfully!");
      
      // Close modal after 2 seconds
      setTimeout(() => {
        setShowModal(false);
        setSuccess("");
      }, 2000);

    } catch (error) {
      console.error("Profile update error:", error);
      setError("Failed to update profile: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    // Validation
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setError("New passwords do not match");
      setLoading(false);
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setError("New password must be at least 6 characters long");
      setLoading(false);
      return;
    }

    if (!passwordForm.currentPassword) {
      setError("Current password is required");
      setLoading(false);
      return;
    }

    try {
      await updatePassword(auth.currentUser, passwordForm.newPassword);
      setSuccess("Password updated successfully!");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: ""
      });
      
      // Close modal after 2 seconds
      setTimeout(() => {
        setShowModal(false);
        setSuccess("");
      }, 2000);

    } catch (error) {
      console.error("Password update error:", error);
      if (error.code === 'auth/requires-recent-login') {
        setError("For security reasons, please log out and log back in before changing your password.");
      } else if (error.code === 'auth/wrong-password') {
        setError("Current password is incorrect");
      } else if (error.code === 'auth/weak-password') {
        setError("Password is too weak. Please choose a stronger password.");
      } else {
        setError("Failed to update password: " + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    if (!loading) {
      setShowModal(false);
    }
  };

  // Don't render if modal is not shown
  if (!showModal) return null;

  return (
    <div className="modal-overlay" onClick={handleCloseModal}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Edit Profile</h3>
          <button 
            className="modal-close" 
            onClick={handleCloseModal}
            disabled={loading}
          >
            ×
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className="modal-tabs">
          <button 
            className={`modal-tab ${activeEditTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveEditTab('profile')}
            disabled={loading}
          >
            Profile Info
          </button>
          <button 
            className={`modal-tab ${activeEditTab === 'password' ? 'active' : ''}`}
            onClick={() => setActiveEditTab('password')}
            disabled={loading}
          >
            Change Password
          </button>
        </div>

        {activeEditTab === 'profile' ? (
          <form onSubmit={handleUpdateProfile} className="edit-form">
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                name="fullName"
                value={editForm.fullName}
                onChange={handleEditFormChange}
                className="form-input"
                required
                disabled={loading}
                placeholder="Enter your full name"
              />
            </div>

            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={editForm.phone}
                onChange={handleEditFormChange}
                className="form-input"
                disabled={loading}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="form-group">
              <label>Preferred Barber</label>
              <select
                name="preferredBarber"
                value={editForm.preferredBarber}
                onChange={handleEditFormChange}
                className="form-input"
                disabled={loading}
              >
                <option value="">Select a barber</option>
                {barbers.map((barber, index) => (
                  <option key={index} value={barber.name}>
                    {barber.name} - {barber.specialty}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={userData?.email || auth.currentUser?.email || ''}
                className="form-input"
                disabled
                style={{ opacity: 0.6 }}
              />
              <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Email cannot be changed for security reasons
              </small>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Updating..." : "Update Profile"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleUpdatePassword} className="edit-form">
            <div className="form-group">
              <label>Current Password *</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordFormChange}
                className="form-input"
                required
                disabled={loading}
                placeholder="Enter your current password"
              />
            </div>

            <div className="form-group">
              <label>New Password *</label>
              <input
                type="password"
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={handlePasswordFormChange}
                className="form-input"
                required
                minLength="6"
                disabled={loading}
                placeholder="Enter new password (minimum 6 characters)"
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password *</label>
              <input
                type="password"
                name="confirmNewPassword"
                value={passwordForm.confirmNewPassword}
                onChange={handlePasswordFormChange}
                className="form-input"
                required
                minLength="6"
                disabled={loading}
                placeholder="Confirm your new password"
              />
            </div>

            <div style={{ 
              background: 'rgba(201, 166, 70, 0.1)', 
              padding: '1rem', 
              borderRadius: '8px', 
              marginBottom: '1rem',
              border: '1px solid var(--primary-gold)'
            }}>
              <p style={{ 
                color: 'var(--primary-gold)', 
                margin: 0, 
                fontSize: '0.9rem',
                fontWeight: '500'
              }}>
                🔒 Security Note: You may need to log in again after changing your password.
              </p>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default EditProfile;