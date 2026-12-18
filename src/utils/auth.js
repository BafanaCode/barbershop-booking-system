// src/utils/auth.js
import { auth, db, isFirebaseAvailable } from "../firebase";
import { signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

export const ROLE_HOME = {
  customer: "/home",
  barber: "/barber",
  admin: "/admin",
};

export const homeForRole = (role) => ROLE_HOME[role] || "/login";

/**
 * Reads the profile that decides the user's role. `users/{uid}` is authoritative.
 * Older customer accounts were written to `customers/{uid}`; they are still honoured
 * (always as role "customer") so existing accounts keep working.
 */
export async function getUserData(uid) {
  if (!isFirebaseAvailable || !db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) return { ...snap.data(), _source: "users" };
  } catch (error) {
    console.error("Error reading users profile:", error);
  }
  try {
    const legacy = await getDoc(doc(db, "customers", uid));
    if (legacy.exists()) return { ...legacy.data(), role: "customer", _source: "customers" };
  } catch (error) {
    // Legacy collection may be unreadable under the new rules; that is fine.
  }
  return null;
}

export function clearUserLocalState() {
  try {
    ["selectedService", "confirmedBookingsAllBarbers", "currentBarber"].forEach(
      (k) => localStorage.removeItem(k)
    );
  } catch {
    // Ignore storage errors
  }
}

export async function logout() {
  clearUserLocalState();
  if (auth) await signOut(auth);
}

export function friendlyAuthError(err) {
  switch (err?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "The email or password is incorrect.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes or reset your password.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact BarberZ.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in.";
    case "auth/weak-password":
      return "Choose a stronger password of at least 8 characters.";
    case "auth/network-request-failed":
      return "Network problem. Check your connection and try again.";
    default:
      return err?.message || "Something went wrong. Please try again.";
  }
}
