// src/components/DashboardShell.js
// Sidebar layout shared by the barber and admin areas.
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Menu } from "lucide-react";
import { Icon, Logo, ThemeToggle } from "./ui";
import { useAuth } from "../context/AuthContext";
import { logout } from "../utils/auth";

export default function DashboardShell({ roleLabel, items, active, onSelect, children }) {
  const [open, setOpen] = useState(false);
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const name = profile?.fullName || user?.displayName || user?.email || "Staff";

  return (
    <div className="shell">
      <aside className={`shell__side ${open ? "open" : ""}`} aria-label={`${roleLabel} navigation`}>
        <div className="shell__brand">
          <Logo to="/" light sub="" />
          <div className="shell__role">{roleLabel}</div>
        </div>
        <nav className="shell__nav">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`navlink ${active === item.id ? "active" : ""}`}
              aria-current={active === item.id ? "page" : undefined}
              onClick={() => {
                onSelect(item.id);
                setOpen(false);
              }}
            >
              <Icon as={item.icon} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="shell__user">
          <strong>{name}</strong>
          <span>{user?.email}</span>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <ThemeToggle light compact />
            <button type="button" className="btn btn--light btn--sm" style={{ flex: 1, marginTop: 0 }} onClick={signOut}>
              <Icon as={LogOut} size={16} /> Sign out
            </button>
          </div>
        </div>
      </aside>
      {open && <div className="shell__scrim" onClick={() => setOpen(false)} />}
      <div className="shell__main">
        <div className="shell__top">
          <Logo to="/" light sub="" />
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <ThemeToggle light compact />
            <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Open navigation">
              <Icon as={Menu} size={22} />
            </button>
          </div>
        </div>
        <main className="shell__content">{children}</main>
      </div>
    </div>
  );
}
