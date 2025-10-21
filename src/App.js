import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { getCurrentUserWithRole } from './utils/auth';

// Import components
import Home from './components/Home';
import MainLogin from './components/MainLogin';
import Login from './components/Login';
import BarberLogin from './components/BarberLogin';
import AdminLogin from './components/AdminLogin';
import Signup from './components/Signup';
import BarberDashboard from './components/BarberDashboard';
import AdminDashboard from './components/AdminDashboard';
import CallShop from './components/CallShop';

// Protected Route Component
function ProtectedRoute({ children, requiredRole, redirectTo = '/login' }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userWithRole = await getCurrentUserWithRole();
        if (userWithRole) {
          setUser(userWithRole);
          if (!requiredRole || userWithRole.role === requiredRole) {
            setAuthorized(true);
          }
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [requiredRole]);

  if (loading) {
    return <div className="loading-indicator">Loading...</div>;
  }

  if (!user) {
    return <Navigate to={redirectTo} replace />;
  }

  if (requiredRole && !authorized) {
    // Redirect based on user role
    const roleRedirects = {
      customer: '/home',
      barber: '/barber-dashboard',
      admin: '/admin-dashboard'
    };
    return <Navigate to={roleRedirects[user.role] || '/login'} replace />;
  }

  return children;
}

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<MainLogin />} />
          <Route path="/main-login" element={<MainLogin />} />
          
          {/* Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/barber-login" element={<BarberLogin />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/signup" element={<Signup />} />
          
          {/* FIXED: Customer Routes - Now using Home component as parent */}
          <Route path="/home" element={
            <ProtectedRoute requiredRole="customer">
              <Home />
            </ProtectedRoute>
          } />
          
          {/* NEW: Call Shop Route */}
          <Route path="/call-shop" element={
            <ProtectedRoute requiredRole="customer">
              <CallShop />
            </ProtectedRoute>
          } />
          
          {/* Protected Barber Routes */}
          <Route path="/barber-dashboard" element={
            <ProtectedRoute requiredRole="barber">
              <BarberDashboard />
            </ProtectedRoute>
          } />
          
          {/* Protected Admin Routes */}
          <Route path="/admin-dashboard" element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } />
          
          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
