import React from "react";
import { Link } from "react-router-dom";

function MainLogin() {
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Welcome to BarberZ</h1>
          <p className="auth-subtitle">Choose your login type to continue</p>
        </div>

        <div className="login-type-selection">
          <Link to="/login" className="login-type-card">
            <div className="login-type-icon">👤</div>
            <h3>Customer Login</h3>
            <p>Book appointments and manage your profile</p>
          </Link>

          <Link to="/barber-login" className="login-type-card">
            <div className="login-type-icon">✂️</div>
            <h3>Barber Portal</h3>
            <p>Manage your schedule and appointments</p>
          </Link>

          <Link to="/admin-login" className="login-type-card">
            <div className="login-type-icon">⚙️</div>
            <h3>Admin Dashboard</h3>
            <p>System administration and management</p>
          </Link>
        </div>

        <div className="auth-footer">
          <p>
            New customer? <Link to="/signup">Create an account</Link>
          </p>
        </div>
      </div>

      <style jsx>{`
        .login-type-selection {
          display: grid;
          grid-template-columns: 1fr;
          gap: 1rem;
          margin: 2rem 0;
        }

        @media (min-width: 768px) {
          .login-type-selection {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        .login-type-card {
          display: block;
          padding: 2rem 1rem;
          background: var(--primary-gray);
          border: 2px solid var(--primary-gold);
          border-radius: 15px;
          text-decoration: none;
          color: var(--text-light);
          text-align: center;
          transition: all 0.3s ease;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        }

        .login-type-card:hover {
          background: rgba(201, 166, 70, 0.1);
          border-color: var(--primary-gold);
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.4);
        }

        .login-type-icon {
          font-size: 2.5rem;
          margin-bottom: 1rem;
          filter: grayscale(0) sepia(1) hue-rotate(35deg) saturate(2)
            brightness(1.2);
        }

        .login-type-card h3 {
          margin: 0.5rem 0;
          color: var(--primary-gold);
          font-size: 1.2rem;
        }

        .login-type-card p {
          margin: 0;
          color: var(--text-muted);
          font-size: 0.9rem;
        }
      `}</style>
    </div>
  );
}

export default MainLogin;
