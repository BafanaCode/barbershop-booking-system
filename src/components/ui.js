// src/components/ui.js
// Shared UI primitives. Icons come from lucide-react (consistent size and stroke).
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ImageOff, X, Scissors, AlertCircle, CheckCircle2, Info, Moon, Sun } from "lucide-react";
import { BOOKING_STATUSES } from "../utils/shopData";
import { useTheme } from "../context/ThemeContext";

export const ICON = { size: 18, strokeWidth: 1.75 };

export function Icon({ as: Cmp, size = ICON.size, ...rest }) {
  return <Cmp size={size} strokeWidth={ICON.strokeWidth} aria-hidden="true" {...rest} />;
}

export function Logo({ to = "/", light = false, sub = "Kimberley" }) {
  return (
    <Link to={to} className={`logo ${light ? "logo--light" : ""}`}>
      <Icon as={Scissors} size={20} />
      <span className="logo__word">BarberZ</span>
      {sub && <span className="logo__sub">{sub}</span>}
    </Link>
  );
}

export function Button({ variant = "primary", size, block, icon: IconCmp, loading, children, className = "", ...rest }) {
  const cls = ["btn", `btn--${variant}`, size ? `btn--${size}` : "", block ? "btn--block" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Icon as={Loader2} className="spin" /> : IconCmp ? <Icon as={IconCmp} /> : null}
      {children}
    </button>
  );
}

export function LinkButton({ to, variant = "primary", size, icon: IconCmp, children, className = "", ...rest }) {
  const cls = ["btn", `btn--${variant}`, size ? `btn--${size}` : "", className].filter(Boolean).join(" ");
  const inner = (
    <>
      {IconCmp && <Icon as={IconCmp} />}
      {children}
    </>
  );
  if (rest.href) return <a className={cls} {...rest}>{inner}</a>;
  return <Link to={to} className={cls} {...rest}>{inner}</Link>;
}

export function Field({ label, error, hint, children, id }) {
  return (
    <div className={`field ${error ? "field--error" : ""}`}>
      {label && <label htmlFor={id}>{label}</label>}
      {children}
      {hint && !error && <p className="field__hint">{hint}</p>}
      {error && <p className="field__error" role="alert">{error}</p>}
    </div>
  );
}

export function Alert({ tone = "error", children }) {
  if (!children) return null;
  const IconCmp = tone === "ok" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;
  return (
    <div className={`alert alert--${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon as={IconCmp} />
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="spinner" role="status">
      <Icon as={Loader2} size={20} className="spin" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon: IconCmp, title, children, action }) {
  return (
    <div className="empty">
      {IconCmp && <Icon as={IconCmp} size={28} />}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function StatusBadge({ status }) {
  const meta = BOOKING_STATUSES[status] || { label: status || "Unknown", tone: "muted" };
  return <span className={`badge badge--${meta.tone}`}>{meta.label}</span>;
}

export function Badge({ tone = "muted", children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </div>
  );
}

/** Image with a graceful fallback block if the file fails to load. */
export function Img({ src, alt, className = "", fallbackLabel, ...rest }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <div className={`img-fallback ${className}`} role="img" aria-label={alt}>
        <Icon as={ImageOff} size={22} />
        {fallbackLabel && <span>{fallbackLabel}</span>}
      </div>
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" decoding="async" onError={() => setFailed(true)} {...rest} />;
}

export function Initials({ name = "", size = 56 }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
  return (
    <div className="initials" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {letters || "B"}
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon as={X} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", danger, onConfirm, onCancel, busy }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}

export function Stars({ value = 0 }) {
  const full = Math.round(value);
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width="14" height="14" viewBox="0 0 24 24" className={n <= full ? "on" : ""} aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}


export function ThemeToggle({ light = false, compact = false }) {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`btn btn--sm theme-toggle ${light ? "btn--light" : "btn--ghost"}`}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <Icon as={isDark ? Sun : Moon} size={15} />
      {!compact && <span>{isDark ? "Light" : "Dark"}</span>}
    </button>
  );
}
