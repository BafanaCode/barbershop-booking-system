// src/components/PublicHome.js
import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  Menu,
  Phone,
  Scissors,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useBarbers, useReviews, useServices } from "../hooks/useCatalog";
import { homeForRole } from "../utils/auth";
import { formatZAR } from "../utils/currency";
import { CREDITS, IMAGES } from "../utils/images";
import { SHOP_INFO } from "../utils/shopData";
import {
  EmptyState,
  Icon,
  Img,
  Initials,
  LinkButton,
  Logo,
  Spinner,
  Stars,
  ThemeToggle,
} from "./ui";

const VisitMap = lazy(() => import("./VisitMap"));

export default function PublicHome() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMap, setShowMap] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const mapHostRef = useRef(null);
  const { user, role } = useAuth();
  const { services, loading: svcLoading } = useServices();
  const { barbers, loading: barbersLoading } = useBarbers();
  const { reviews, loading: reviewsLoading } = useReviews();

  useEffect(() => {
    document.title = "BarberZ | Precision Grooming & Appointment Booking";
  }, []);

  useEffect(() => {
    if (showMap || !mapHostRef.current || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShowMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px" }
    );
    observer.observe(mapHostRef.current);
    return () => observer.disconnect();
  }, [showMap]);

  const portalPath = user && role ? homeForRole(role) : "/login";
  const ctaLabel = user && role ? "Open portal" : "Book appointment";
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${SHOP_INFO.lat},${SHOP_INFO.lng}`;

  return (
    <div className="bz-public">
      <header className="site-header">
        <div className="container site-header__in">
          <Logo light />

          <nav
            className={`site-nav ${menuOpen ? "open" : ""}`}
            aria-label="Primary navigation"
          >
            <a href="#about" onClick={() => setMenuOpen(false)}>
              About
            </a>
            <a href="#services" onClick={() => setMenuOpen(false)}>
              Services
            </a>
            <a href="#barbers" onClick={() => setMenuOpen(false)}>
              Barbers
            </a>
            <a href="#reviews" onClick={() => setMenuOpen(false)}>
              Reviews
            </a>
            <a href="#visit" onClick={() => setMenuOpen(false)}>
              Location
            </a>
            {!user && (
              <Link
                to="/login"
                className="site-nav__mobile-only"
                onClick={() => setMenuOpen(false)}
              >
                Sign in
              </Link>
            )}
          </nav>

          <div className="site-header__cta">
            <ThemeToggle light compact />
            {!user && (
              <LinkButton
                to="/login"
                variant="light"
                size="sm"
                className="site-header__signin"
              >
                Sign in
              </LinkButton>
            )}
            <LinkButton to={portalPath} variant="primary" size="sm">
              {ctaLabel}
            </LinkButton>
          </div>

          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon as={menuOpen ? X : Menu} size={22} />
          </button>
        </div>
      </header>

      <section className="hero">
          <img
            src={IMAGES.hero}
            alt="BarberZ barbershop interior with leather chairs and warm lighting"
            className="hero__img"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        <div className="container hero__in">
          <span className="eyebrow eyebrow--light">
            Lawson Street, Kimberley
          </span>
          <h1>Sharp cuts, beard trims, and hot towel shaves.</h1>
          <p>
            Choose your barber, check open time slots, and book your next visit online.
          </p>
          <div className="hero__cta">
            <LinkButton
              to={portalPath}
              variant="primary"
              icon={Calendar}
            >
              {ctaLabel}
            </LinkButton>
            <a href="#services" className="btn btn--light">
              View services &amp; prices
            </a>
          </div>
          <div className="hero__facts">
            <span>
              <Icon as={Scissors} size={16} />
              {services.length} grooming services
            </span>
            <span>
              <Icon as={Clock} size={16} />
              Slots from 9:00 AM to 5:00 PM
            </span>
            <span>
              <Icon as={MapPin} size={16} />
              {SHOP_INFO.shortAddress}
            </span>
          </div>
        </div>
      </section>

      <section id="about" className="section">
        <div className="container about">
          <div className="about__img">
            <Img
              src={IMAGES.storefront}
              alt="BarberZ storefront window"
              fallbackLabel="BarberZ Shop"
            />
          </div>
          <div>
            <span className="eyebrow">About the shop</span>
            <h2>Classic barbering, booked online.</h2>
            <p>
              Stop in for a clean cut, a beard trim, or a hot towel shave. Every
              appointment is booked directly with the barber you choose.
            </p>
            <ul className="points">
              <li>
                <Icon as={Scissors} size={18} />
                <div>
                  <strong>Choose your barber</strong>
                  <span>
                    Pick a barber by specialty and experience before you arrive.
                  </span>
                </div>
              </li>
              <li>
                <Icon as={Clock} size={18} />
                <div>
                  <strong>Upfront prices and times</strong>
                  <span>
                    See the price and duration for every service before you book.
                  </span>
                </div>
              </li>
              <li>
                <Icon as={ShieldCheck} size={18} />
                <div>
                  <strong>Live slot availability</strong>
                  <span>
                    Open times update as bookings are made so your slot is held for you.
                  </span>
                </div>
              </li>
            </ul>
            <LinkButton
              to={portalPath}
              variant="dark"
              icon={ArrowRight}
            >
              Book appointment
            </LinkButton>
          </div>
        </div>
      </section>

      <section id="services" className="section section--ink on-ink">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Service menu</span>
              <h2>Services &amp; Pricing</h2>
            </div>
            <p>
              Browse our services and book your next appointment.
            </p>
          </div>

          {svcLoading ? (
            <Spinner label="Loading services" />
          ) : (
            <div className="svc-grid">
              {services.map((service) => (
                <article key={service.id} className="svc">
                  <div className="svc__img">
                    <Img
                      src={service.image}
                      alt={service.name}
                      fallbackLabel={service.name}
                    />
                  </div>
                  <div className="svc__body">
                    <div className="svc__row">
                      <h3>{service.name}</h3>
                      <span className="svc__price">
                        {formatZAR(service.price)}
                      </span>
                    </div>
                    <span className="svc__meta">{service.duration}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="barbers" className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">The team</span>
              <h2>Meet Our Barbers</h2>
            </div>
            <p>
              Pick your preferred barber when booking an appointment.
            </p>
          </div>

          {barbersLoading ? (
            <Spinner label="Loading barbers" />
          ) : barbers.length === 0 ? (
            <EmptyState
              icon={Scissors}
              title="Barber profiles are being updated"
              children="Sign in to view available appointment times."
            />
          ) : (
            <div className="team">
              {barbers.map((barber) => (
                <article key={barber.id} className="member">
                  <Initials name={barber.name} size={56} />
                  <div>
                    <h3>{barber.name}</h3>
                    <p>
                      {barber.specialty || "Barber"}
                      {barber.experience ? ` • ${barber.experience}` : ""}
                    </p>
                    {barber.rating != null && <Stars value={barber.rating} />}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="reviews" className="section section--paper2">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Client feedback</span>
              <h2>Customer Reviews</h2>
            </div>
            <LinkButton to={portalPath} variant="ghost">
              Leave a review
            </LinkButton>
          </div>

          {reviewsLoading ? (
            <Spinner label="Loading reviews" />
          ) : reviews.length === 0 ? (
            <EmptyState
              title="No customer reviews yet"
              children="Completed appointments can be reviewed directly from your customer portal."
            />
          ) : (
            <div className="reviews">
              {reviews.slice(0, 6).map((rev) => (
                <article key={rev.id} className="review">
                  <Stars value={rev.rating} />
                  <blockquote>“{rev.text}”</blockquote>
                  <footer>
                    <strong>{rev.name}</strong>
                    {rev.service ? ` • ${rev.service}` : ""}
                    {rev.barber ? ` with ${rev.barber}` : ""}
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="visit" className="section section--ink on-ink">
        <div className="container">
          <div className="visit">
            <div className="visit__info">
              <div>
                <span className="eyebrow">Visit the shop</span>
                <h3>Find BarberZ in Kimberley</h3>
              </div>
              <dl>
                <dt>Address</dt>
                <dd>{SHOP_INFO.address}</dd>

                <dt>Online Booking Slots</dt>
                <dd>
                  {SHOP_INFO.openingHours || "9:00 AM – 5:00 PM"}
                </dd>

                {SHOP_INFO.phone && (
                  <>
                    <dt>Telephone</dt>
                    <dd>
                      <a href={`tel:${SHOP_INFO.phone}`}>
                        <Icon as={Phone} size={14} /> {SHOP_INFO.phone}
                      </a>
                    </dd>
                  </>
                )}
              </dl>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <LinkButton
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  icon={ExternalLink}
                >
                  Directions in Google Maps
                </LinkButton>
                <LinkButton to={portalPath} variant="light">
                  {ctaLabel}
                </LinkButton>
              </div>
            </div>

            <div className="visit__map" ref={mapHostRef}>
              {showMap ? (
                <Suspense
                  fallback={
                    <div
                      style={{
                        minHeight: 380,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <Spinner label="Loading map" />
                    </div>
                  }
                >
                  <VisitMap />
                </Suspense>
              ) : (
                <div
                  style={{
                    minHeight: 380,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Spinner label="Loading map" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div className="footer__grid">
            <div>
              <Logo light />
              <p style={{ marginTop: 12, maxWidth: "38ch" }}>
                {SHOP_INFO.shortAddress}. Precision cuts, beard grooming, and
                online appointment scheduling.
              </p>
            </div>
            <div>
              <h4>Customer</h4>
              <ul>
                <li>
                  <Link to="/login">Sign in</Link>
                </li>
                <li>
                  <Link to="/signup">Create account</Link>
                </li>
                <li>
                  <a href="#services">Services &amp; prices</a>
                </li>
                <li>
                  <a href="#visit">Location</a>
                </li>
              </ul>
            </div>
            <div>
              <h4>Business</h4>
              <ul>
                <li>
                  <Link to="/staff">Staff sign in</Link>
                </li>
                <li>
                  <a href="#barbers">Our barbers</a>
                </li>
                <li>
                  <a href="#reviews">Reviews</a>
                </li>
              </ul>
            </div>
          </div>

          <div className="footer__bottom">
            <span>
              © {new Date().getFullYear()} {SHOP_INFO.name}. All rights reserved.
            </span>
            <span className="credits">
              Photography credits:{" "}
              {CREDITS.map((c, idx) => (
                <React.Fragment key={c.file}>
                  {idx > 0 ? ", " : ""}
                  <a href={c.source} target="_blank" rel="noopener noreferrer">
                    {c.photographer} ({c.platform})
                  </a>
                </React.Fragment>
              ))}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
