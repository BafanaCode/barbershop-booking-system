import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// Get user role from Firestore
export const getUserRole = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data().role;
    }
    return null;
  } catch (error) {
    console.error('Error getting user role:', error);
    return null;
  }
};

// Get user data from Firestore
export const getUserData = async (uid) => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return userDoc.data();
    }
    return null;
  } catch (error) {
    console.error('Error getting user data:', error);
    return null;
  }
};

// Role-based login function
export const loginWithRole = async (email, password, expectedRole) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Get user role from Firestore
    const userRole = await getUserRole(user.uid);
    
    if (!userRole) {
      await signOut(auth);
      throw new Error('User role not found. Please contact administrator.');
    }
    
    if (userRole !== expectedRole) {
      await signOut(auth);
      throw new Error(`Access denied. This login is for ${expectedRole}s only.`);
    }
    
    return { user, role: userRole };
  } catch (error) {
    throw error;
  }
};

// Customer login
export const loginCustomer = async (email, password) => {
  return await loginWithRole(email, password, 'customer');
};

// Barber login
export const loginBarber = async (email, password) => {
  return await loginWithRole(email, password, 'barber');
};

// Admin login
export const loginAdmin = async (email, password) => {
  return await loginWithRole(email, password, 'admin');
};

// Logout function
export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};

// Check if user is authenticated and has specific role
export const checkUserRole = async (requiredRole) => {
  const user = auth.currentUser;
  if (!user) {
    return false;
  }
  
  const userRole = await getUserRole(user.uid);
  return userRole === requiredRole;
};

// Get current user with role
export const getCurrentUserWithRole = async () => {
  const user = auth.currentUser;
  if (!user) {
    return null;
  }
  
  const userData = await getUserData(user.uid);
  return {
    ...user,
    role: userData?.role,
    userData
  };
};

// Role-based redirect paths
export const getRedirectPath = (role) => {
  switch (role) {
    case 'customer':
      return '/home';
    case 'barber':
      return '/barber-dashboard';
    case 'admin':
      return '/admin-dashboard';
    default:
      return '/login';
  }
};