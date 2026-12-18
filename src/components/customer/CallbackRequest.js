// src/components/customer/CallbackRequest.js
import React, { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { Phone, PhoneCall } from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { SHOP_INFO } from "../../utils/shopData";
import { Alert, Button, Field, LinkButton, PageHeader } from "../ui";

export default function CallbackRequest() {
  const { user, profile } = useAuth();
  const [name, setName] = useState(profile?.fullName || user?.displayName || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [preferredTime, setPreferredTime] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!name.trim() || !phone.trim()) {
      setError("Enter your name and phone number.");
      return;
    }
    if (!isFirebaseAvailable || !db) {
      setError("Service is unavailable right now.");
      return;
    }

    setBusy(true);
    try {
      await addDoc(collection(db, "callbackRequests"), {
        userId: user?.uid || null,
        name: name.trim(),
        phone: phone.trim(),
        preferredTime: preferredTime.trim(),
        notes: notes.trim(),
        status: "pending",
        requestDate: new Date().toISOString(),
        createdAt: serverTimestamp(),
      });
      setPreferredTime("");
      setNotes("");
      setNotice("Callback request sent. Our team will reach out shortly.");
    } catch (err) {
      console.error("Callback request error:", err);
      setError("Could not submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <PageHeader
        title="Request a Callback"
        subtitle="Leave your number and preferred time and BarberZ will call you back."
        actions={
          SHOP_INFO.phone && (
            <LinkButton
              href={`tel:${SHOP_INFO.phone}`}
              variant="ghost"
              icon={Phone}
            >
              Call {SHOP_INFO.phone}
            </LinkButton>
          )
        }
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="card" style={{ maxWidth: 560 }}>
        <div className="card__head">
          <h2>Callback details</h2>
        </div>
        <div className="card__body">
          <form onSubmit={submit}>
            <Field label="Your name" id="cb-name">
              <input
                id="cb-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={busy}
                required
              />
            </Field>
            <Field label="Phone number" id="cb-phone">
              <input
                id="cb-phone"
                className="input"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={busy}
                required
              />
            </Field>
            <Field label="Preferred time" id="cb-time" hint="Optional, e.g. Afternoon between 2 PM and 4 PM">
              <input
                id="cb-time"
                className="input"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                disabled={busy}
              />
            </Field>
            <Field label="Message" id="cb-notes">
              <textarea
                id="cb-notes"
                className="textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How can we help?"
                disabled={busy}
              />
            </Field>
            <Button type="submit" variant="dark" icon={PhoneCall} loading={busy}>
              Send callback request
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
