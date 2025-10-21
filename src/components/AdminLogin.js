// src/components/AdminLogin.js
import React, { useState } from "react";
import { loginAdmin } from "../utils/auth";
import { useNavigate, Link } from "react-router-dom";

function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!form.email.trim() || !form.password.trim()) {
      setError("Please enter both email and password");
      setLoading(false);
      return;
    }

    try {
      await loginAdmin(form.email, form.password);
      // Force navigation to admin dashboard
      navigate("/admin-dashboard", { replace: true });
    } catch (err) {
      switch (err.code) {
        case 'auth/user-not-found':
          setError("No admin account found with this email address");
          break;
        case 'auth/wrong-password':
          setError("Incorrect password");
          break;
        case 'auth/too-many-requests':
          setError("Too many failed attempts. Please try again later");
          break;
        case 'auth/user-disabled':
          setError("This account has been disabled");
          break;
        case 'auth/insufficient-permissions':
          setError("Access denied. Admin privileges required");
          break;
        default:
          setError(err.message || "Invalid email or password");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Admin Dashboard</h1>
          <p className="auth-subtitle">Sign in to your BarberZ admin account</p>
        </div>

        {/* Login Type Navigation */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '1rem', 
          marginBottom: '1.5rem',
          flexWrap: 'wrap'
        }}>
          <Link 
            to="/login" 
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: 'transparent',
              color: 'var(--primary-gold)',
              textDecoration: 'none',
              border: '2px solid var(--primary-gold)',
              borderRadius: '5px',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}
          >
            Customer
          </Link>
          <Link 
            to="/barber-login" 
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: 'transparent',
              color: 'var(--primary-gold)',
              textDecoration: 'none',
              border: '2px solid var(--primary-gold)',
              borderRadius: '5px',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}
          >
            Barber
          </Link>
          <Link 
            to="/admin-login" 
            style={{
              padding: '0.5rem 1rem',
              backgroundColor: 'var(--primary-gold)',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '5px',
              fontSize: '0.9rem',
              fontWeight: 'bold'
            }}
          >
            Admin
          </Link>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <input
              name="email"
              type="email"
              placeholder="Admin Email Address"
              value={form.email}
              onChange={handleChange}
              className="form-input"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <input
              name="password"
              type="password"
              placeholder="Admin Password"
              value={form.password}
              onChange={handleChange}
              className="form-input"
              required
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Signing In..." : "Sign In as Admin"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            <Link to="/">← Back to main login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;