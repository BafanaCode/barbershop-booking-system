// src/components/customer/Profile.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { KeyRound, LogOut, Save } from "lucide-react";
import { auth, db } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { friendlyAuthError, logout } from "../../utils/auth";
import { Alert, Button, Field, Initials, PageHeader } from "../ui";

export default function Profile() {
  const { user, profile, refresh } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setFullName(profile?.fullName || user?.displayName || "");
    setPhone(profile?.phone || "");
  }, [profile, user]);

  const validate = () => {
    const errs = {};
    if (fullName.trim().length < 2) errs.fullName = "Enter your full name.";
    if (phone.trim() && !/^[+]?[0-9 ()-]{9,16}$/.test(phone.trim())) {
      errs.phone = "Enter a valid phone number.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!validate() || !user) return;

    setBusy(true);
    try {
      const trimmedName = fullName.trim();
      const trimmedPhone = phone.trim();
      await updateProfile(auth.currentUser, { displayName: trimmedName });

      if (profile?._source === "customers") {
        // Migrate legacy profile safely into users/{uid} without changing role
        await setDoc(doc(db, "users", user.uid), {
          fullName: trimmedName,
          email: user.email,
          phone: trimmedPhone,
          role: "customer",
          memberSince: profile.memberSince || new Date().toISOString(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, "users", user.uid), {
          fullName: trimmedName,
          phone: trimmedPhone,
          updatedAt: serverTimestamp(),
        });
      }

      await refresh();
      setNotice("Profile updated.");
    } catch (err) {
      console.error("Profile update failed:", err);
      setError("Could not save profile changes.");
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    setError("");
    setNotice("");
    if (!user?.email) return;
    try {
      await sendPasswordResetEmail(auth, user.email);
      setNotice(`Password reset link sent to ${user.email}.`);
    } catch (err) {
      setError(friendlyAuthError(err));
    }
  };

  const signOut = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="stack">
      <PageHeader
        title="Profile & Settings"
        subtitle="Update your contact details or manage your account security."
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="grid-main">
        <div className="card">
          <div className="card__head">
            <h2>Personal details</h2>
          </div>
          <div className="card__body">
            <form onSubmit={save}>
              <Field label="Full name" id="prof-name" error={fieldErrors.fullName}>
                <input
                  id="prof-name"
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={busy}
                  required
                />
              </Field>
              <Field label="Email address" id="prof-email" hint="Email cannot be changed here.">
                <input
                  id="prof-email"
                  className="input"
                  value={user?.email || ""}
                  disabled
                />
              </Field>
              <Field label="Phone number" id="prof-phone" error={fieldErrors.phone}>
                <input
                  id="prof-phone"
                  className="input"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={busy}
                />
              </Field>
              <Button type="submit" variant="dark" icon={Save} loading={busy}>
                Save changes
              </Button>
            </form>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card__body" style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <Initials name={fullName || user?.email || "C"} size={56} />
              <div>
                <h3>{fullName || "Customer"}</h3>
                <p className="cell-sub">{user?.email}</p>
                {profile?.memberSince && (
                  <p className="cell-sub" style={{ marginTop: 4 }}>
                    Member since{" "}
                    {new Date(profile.memberSince).toLocaleDateString("en-ZA", {
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__head">
              <h2>Account security</h2>
            </div>
            <div className="card__body stack" style={{ gap: 10 }}>
              <Button
                variant="ghost"
                block
                icon={KeyRound}
                onClick={sendReset}
              >
                Send password reset email
              </Button>
              <Button
                variant="danger"
                block
                icon={LogOut}
                onClick={signOut}
              >
                Sign out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
