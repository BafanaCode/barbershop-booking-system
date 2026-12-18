// src/context/AuthContext.js
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, isFirebaseAvailable } from "../firebase";
import { clearUserLocalState, getUserData } from "../utils/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, profile: null });
  const seqRef = useRef(0);

  const load = useCallback(async (user) => {
    const seq = ++seqRef.current;

    if (!user) {
      clearUserLocalState();
      setState({ loading: false, user: null, profile: null });
      return;
    }

    // Clear previous user's profile immediately while loading the new user's profile
    setState({ loading: true, user, profile: null });
    try {
      const profile = await getUserData(user.uid);
      if (seq !== seqRef.current) return; // Ignore stale async result
      setState({ loading: false, user, profile });
    } catch (error) {
      if (seq !== seqRef.current) return;
      console.error("Auth profile load failed:", error);
      setState({ loading: false, user, profile: null });
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseAvailable || !auth) {
      setState({ loading: false, user: null, profile: null });
      return undefined;
    }
    return onAuthStateChanged(auth, load);
  }, [load]);

  const refresh = useCallback(async () => {
    if (auth?.currentUser) await load(auth.currentUser);
  }, [load]);

  const value = useMemo(
    () => ({
      loading: state.loading,
      user: state.user,
      profile: state.profile,
      role: state.profile?.role || null,
      refresh,
    }),
    [state, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
