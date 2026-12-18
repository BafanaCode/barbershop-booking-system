// src/components/customer/CustomerPortal.js
import React, { Suspense, lazy, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Home as HomeIcon,
  ListChecks,
  LogOut,
  MapPin,
  Scissors,
  ShoppingBag,
  Star,
  User,
} from "lucide-react";
import { logout } from "../../utils/auth";
import { Icon, Logo, ThemeToggle } from "../ui";
import Overview from "./Overview";
import Booking from "./Booking";
import MyAppointments from "./MyAppointments";
import ServicesView from "./ServicesView";
import Shop from "./Shop";
import ReviewsView from "./ReviewsView";
import Profile from "./Profile";
import CallbackRequest from "./CallbackRequest";

const StoreLocator = lazy(() => import("../StoreLocator"));

const TABS = [
  { id: "overview", label: "Overview", icon: HomeIcon },
  { id: "book", label: "Book", icon: Calendar },
  { id: "appointments", label: "Appointments", icon: ListChecks },
  { id: "services", label: "Services", icon: Scissors },
  { id: "shop", label: "Shop", icon: ShoppingBag },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "profile", label: "Profile", icon: User },
];

export default function CustomerPortal() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [preselectedService, setPreselectedService] = useState(null);
  const [showLocator, setShowLocator] = useState(false);

  useEffect(() => {
    document.title = "Customer Portal | BarberZ";
  }, []);

  const handleBookService = (service) => {
    setPreselectedService(service);
    setTab("book");
  };

  const signOut = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="portal">
      <header className="portal__bar">
        <div className="portal__bar-in">
          <Logo to="/" light sub="" />

          <nav className="portal__nav" aria-label="Customer portal navigation">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`portal__link ${tab === t.id ? "active" : ""}`}
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => setTab(t.id)}
              >
                <Icon as={t.icon} size={16} />
                {t.label}
              </button>
            ))}
          </nav>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <ThemeToggle light compact />
            <button
              type="button"
              className="btn btn--light btn--sm"
              onClick={() => setShowLocator(true)}
            >
              <Icon as={MapPin} size={15} /> Find us
            </button>
            <button
              type="button"
              className="btn btn--light btn--sm"
              onClick={signOut}
            >
              <Icon as={LogOut} size={15} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="portal__main">
        {tab === "overview" && (
          <Overview
            onNavigate={setTab}
            onOpenLocator={() => setShowLocator(true)}
          />
        )}
        {tab === "book" && (
          <Booking
            initialService={preselectedService}
            onBooked={() => setPreselectedService(null)}
          />
        )}
        {tab === "appointments" && (
          <MyAppointments onBook={() => setTab("book")} />
        )}
        {tab === "services" && (
          <ServicesView onSelectService={handleBookService} />
        )}
        {tab === "shop" && <Shop />}
        {tab === "reviews" && <ReviewsView />}
        {tab === "profile" && <Profile />}
        {tab === "callback" && <CallbackRequest />}
      </main>

      {showLocator && (
        <Suspense fallback={null}>
          <StoreLocator onClose={() => setShowLocator(false)} />
        </Suspense>
      )}
    </div>
  );
}
