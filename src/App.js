// src/App.js
import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { homeForRole } from "./utils/auth";
import { Spinner } from "./components/ui";
import { Login, Signup, StaffLogin } from "./components/auth/AuthPages";

const PublicHome = lazy(() => import("./components/PublicHome"));
const CustomerPortal = lazy(() => import("./components/customer/CustomerPortal"));
const BarberApp = lazy(() => import("./components/barber/BarberApp"));
const AdminApp = lazy(() => import("./components/admin/AdminApp"));

function RequireRole({ role: requiredRole, loginPath = "/login", children }) {
  const { loading, user, role } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <Spinner label="Verifying session" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={loginPath} replace />;
  }

  if (!role) {
    return <Navigate to={loginPath} replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  return <React.Fragment key={user.uid}>{children}</React.Fragment>;
}

export default function App() {
  return (
    <Router>
      <Suspense
        fallback={
          <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
            <Spinner label="Loading" />
          </div>
        }
      >
        <Routes>
        <Route path="/" element={<PublicHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/staff" element={<StaffLogin />} />
        <Route path="/signup" element={<Signup />} />

        {/* Legacy auth/portal redirects */}
        <Route path="/main-login" element={<Navigate to="/login" replace />} />
        <Route path="/barber-login" element={<Navigate to="/staff" replace />} />
        <Route path="/admin-login" element={<Navigate to="/staff" replace />} />
        <Route path="/barber-dashboard" element={<Navigate to="/barber" replace />} />
        <Route path="/admin-dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="/admin/reviews" element={<Navigate to="/admin" replace />} />
        <Route path="/call-shop" element={<Navigate to="/home" replace />} />
        <Route path="/find-location" element={<Navigate to="/home" replace />} />

        <Route
          path="/home"
          element={
            <RequireRole role="customer" loginPath="/login">
              <CustomerPortal />
            </RequireRole>
          }
        />
        <Route
          path="/barber"
          element={
            <RequireRole role="barber" loginPath="/staff">
              <BarberApp />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole role="admin" loginPath="/staff">
              <AdminApp />
            </RequireRole>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
