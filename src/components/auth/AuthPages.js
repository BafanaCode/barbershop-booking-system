// src/components/auth/AuthPages.js
// Single customer sign-in (/login), discreet staff sign-in (/staff), and customer registration (/signup).
// Roles are always verified from Firestore after authentication; public signup only creates 'customer'
// and signs the user out so they must explicitly sign in.
import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { ArrowLeft } from "lucide-react";
import { auth, db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import {
  clearUserLocalState,
  friendlyAuthError,
  getUserData,
  homeForRole,
  logout,
} from "../../utils/auth";
import { IMAGES } from "../../utils/images";
import { Alert, Button, Field, Icon, Logo, ThemeToggle } from "../ui";

const SUPPORTED_ROLES = new Set(["customer", "barber", "admin"]);

function AuthLayout({ children, quote }) {
  return (
    <div className="auth">
      <div
        className="auth__photo"
        style={{ backgroundImage: `url(${IMAGES.interior})` }}
      >
        <Logo light />
        <p className="auth__quote">{quote}</p>
      </div>
      <div className="auth__panel">
        <div className="auth__box">
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
            <ThemeToggle compact />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, disabled }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input
        id={id}
        className="input"
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        disabled={disabled}
        required
      />
      <button
        type="button"
        className="btn btn--link btn--sm"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

function useRoleRedirect(disabled) {
  const { loading, user, role } = useAuth();
  return {
    loading,
    user,
    role,
    to: !disabled && !loading && user && role ? homeForRole(role) : null,
  };
}

function SignInForm({ staff }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    location.state?.registrationSuccess || ""
  );

  const { loading, user, role, to } = useRoleRedirect(busy);

  useEffect(() => {
    document.title = staff ? "Staff sign in | BarberZ" : "Sign in | BarberZ";
  }, [staff]);

  useEffect(() => {
    if (location.state?.registrationSuccess) {
      setNotice(location.state.registrationSuccess);
    }
  }, [location.state]);

  if (to) return <Navigate to={to} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!isFirebaseAvailable || !auth) {
      return setError("Sign-in is unavailable right now. Please try again later.");
    }
    if (!email.trim() || !password) {
      return setError("Enter your email address and password.");
    }

    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const profileData = await getUserData(cred.user.uid);
      const verifiedRole = profileData?.role || null;

      if (!profileData || !verifiedRole) {
        await signOut(auth);
        clearUserLocalState();
        setError("Your account profile could not be verified. Please contact BarberZ.");
        setBusy(false);
        return;
      }

      if (!SUPPORTED_ROLES.has(verifiedRole)) {
        await signOut(auth);
        clearUserLocalState();
        setError("Your account role is not supported. Please contact BarberZ.");
        setBusy(false);
        return;
      }

      if (staff && verifiedRole === "customer") {
        await signOut(auth);
        clearUserLocalState();
        setError("This sign-in is for BarberZ staff only. Please use Customer sign in.");
        setBusy(false);
        return;
      }

      await refresh();
      navigate(homeForRole(verifiedRole), { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  };

  const reset = async () => {
    setError("");
    setNotice("");
    if (!email.trim()) {
      return setError("Enter your email address first, then choose Forgot password.");
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      if (err?.code !== "auth/user-not-found") {
        return setError(friendlyAuthError(err));
      }
    }
    setNotice("If an account exists for that email, a password reset link has been sent.");
  };

  if (!busy && !loading && user && !role) {
    return (
      <>
        <h1>Account not ready</h1>
        <p>
          This account has no verified BarberZ profile attached. Please contact
          the shop so it can be set up.
        </p>
        <Button variant="dark" onClick={logout}>
          Sign out
        </Button>
      </>
    );
  }

  return (
    <>
      <Link to="/" className="auth__back">
        <Icon as={ArrowLeft} size={16} /> Back to website
      </Link>
      <h1>{staff ? "Staff sign in" : "Welcome back"}</h1>
      <p>
        {staff
          ? "For BarberZ barbers and administrators."
          : "Sign in to book and manage your appointments."}
      </p>
      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>
      <form onSubmit={submit} noValidate={false}>
        <Field label="Email address" id="email">
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
        </Field>
        <Field label="Password" id="password">
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={busy}
          />
        </Field>
        <Button
          type="submit"
          variant="dark"
          block
          loading={busy || (Boolean(user) && loading)}
        >
          Sign in
        </Button>
      </form>
      <p className="auth__alt">
        <button type="button" className="btn btn--link" onClick={reset}>
          Forgot password?
        </button>
      </p>
      {staff ? (
        <p className="auth__alt">
          <Link to="/login">Customer sign in</Link>
        </p>
      ) : (
        <>
          <p className="auth__alt">
            New to BarberZ? <Link to="/signup">Create an account</Link>
          </p>
          <p className="auth__alt">
            <Link to="/staff">Staff sign in</Link>
          </p>
        </>
      )}
    </>
  );
}

export function Login() {
  return (
    <AuthLayout quote="Sign in to manage your appointments.">
      <SignInForm staff={false} />
    </AuthLayout>
  );
}

export function StaffLogin() {
  return (
    <AuthLayout quote="Barber and administrator sign in.">
      <SignInForm staff />
    </AuthLayout>
  );
}

export function Signup() {
  const navigate = useNavigate();
  const { loading, user, role } = useAuth();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Create account | BarberZ";
  }, []);

  if (!busy && !loading && user && role) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!/^[+]?[0-9 ()-]{9,16}$/.test(form.phone.trim())) {
      next.phone = "Enter a valid phone number.";
    }
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    if (form.password !== form.confirm) next.confirm = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!isFirebaseAvailable || !auth || !db) {
      return setError("Registration is unavailable right now. Please try again later.");
    }
    if (!validate()) return;

    setBusy(true);
    let createdAuthUser = false;
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password
      );
      createdAuthUser = true;

      await updateProfile(cred.user, { displayName: form.fullName.trim() });

      // Public registration always creates a 'customer' profile; Firestore rules enforce this server-side.
      await setDoc(doc(db, "users", cred.user.uid), {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: "customer",
        memberSince: new Date().toISOString(),
        createdAt: serverTimestamp(),
      });

      // Sign the newly created user out so they explicitly sign in on /login.
      await signOut(auth);
      clearUserLocalState();

      navigate("/login", {
        replace: true,
        state: {
          registrationSuccess:
            "Your account has been created. Please sign in to continue.",
        },
      });
    } catch (err) {
      if (createdAuthUser && auth.currentUser) {
        try {
          await signOut(auth);
          clearUserLocalState();
        } catch {
          // Ignore cleanup sign-out error
        }
      }
      setError(friendlyAuthError(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout quote="Create an account to book your next visit.">
      <Link to="/" className="auth__back">
        <Icon as={ArrowLeft} size={16} /> Back to website
      </Link>
      <h1>Create your account</h1>
      <p>Book appointments, track your visits and order products.</p>
      <Alert tone="error">{error}</Alert>
      <form onSubmit={submit}>
        <Field label="Full name" id="fullName" error={errors.fullName}>
          <input
            id="fullName"
            className="input"
            autoComplete="name"
            value={form.fullName}
            onChange={set("fullName")}
            disabled={busy}
            required
          />
        </Field>
        <div className="form-row">
          <Field label="Email address" id="email">
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              disabled={busy}
              required
            />
          </Field>
          <Field label="Phone number" id="phone" error={errors.phone}>
            <input
              id="phone"
              className="input"
              type="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={set("phone")}
              disabled={busy}
              required
            />
          </Field>
        </div>
        <Field
          label="Password"
          id="password"
          error={errors.password}
          hint="At least 8 characters."
        >
          <PasswordInput
            id="password"
            value={form.password}
            onChange={set("password")}
            autoComplete="new-password"
            disabled={busy}
          />
        </Field>
        <Field label="Confirm password" id="confirm" error={errors.confirm}>
          <PasswordInput
            id="confirm"
            value={form.confirm}
            onChange={set("confirm")}
            autoComplete="new-password"
            disabled={busy}
          />
        </Field>
        <Button type="submit" variant="dark" block loading={busy}>
          Create account
        </Button>
      </form>
      <p className="auth__alt">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
