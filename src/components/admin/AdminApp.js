// src/components/admin/AdminApp.js
import React, { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import {
  BarChart3,
  Calendar,
  History,
  LayoutDashboard,
  Package,
  PhoneCall,
  Receipt,
  Scissors,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { invalidateCatalogCache } from "../../hooks/useCatalog";
import { recordAuditLog } from "../../utils/auditLog";
import {
  reassignBookingBarber,
  setBookingStatus,
  SlotTakenError,
} from "../../utils/bookingService";
import DashboardShell from "../DashboardShell";
import { Alert, Spinner } from "../ui";
import AdminOverview from "./AdminOverview";
import AdminAppointments from "./AdminAppointments";
import {
  AdminBarbers,
  AdminCustomers,
  AdminProducts,
  AdminServices,
} from "./AdminCatalogs";
import {
  AdminAuditLogs,
  AdminCallbacks,
  AdminOrders,
  AdminReviewsView,
} from "./AdminOperations";

const AdminAnalytics = lazy(() => import("./AdminAnalytics"));

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "appointments", label: "Appointments", icon: Calendar },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "customers", label: "Customers", icon: Users },
  { id: "barbers", label: "Barbers", icon: Scissors },
  { id: "services", label: "Services", icon: Sparkles },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: Receipt },
  { id: "callbacks", label: "Callbacks", icon: PhoneCall },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "audit", label: "Activity log", icon: History },
];

export default function AdminApp() {
  const [section, setSection] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");

  const [data, setData] = useState({
    bookings: [],
    customers: [],
    barbers: [],
    services: [],
    products: [],
    orders: [],
    callbacks: [],
    reviews: [],
    auditLogs: [],
  });

  useEffect(() => {
    document.title = "Administrator | BarberZ";
  }, []);

  const loadAll = useCallback(async () => {
    if (!isFirebaseAvailable || !db) {
      setLoading(false);
      return;
    }
    setError("");
    invalidateCatalogCache();
    try {
      const [bSnap, cSnap, barSnap, sSnap, pSnap, oSnap, cbSnap, rSnap] =
        await Promise.all([
          getDocs(collection(db, "bookings")),
          getDocs(
            query(collection(db, "users"), where("role", "==", "customer"))
          ),
          getDocs(collection(db, "barbers")),
          getDocs(collection(db, "services")),
          getDocs(collection(db, "products")),
          getDocs(collection(db, "orders")),
          getDocs(collection(db, "callbackRequests")),
          getDocs(collection(db, "reviews")),
        ]);

      let auditLogs = [];
      try {
        const logSnap = await getDocs(
          query(collection(db, "auditLogs"), orderBy("createdAt", "desc"), limit(50))
        );
        auditLogs = logSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch {
        // auditLogs may not exist or lack index on initial setup
      }

      setData({
        bookings: bSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        customers: cSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        barbers: barSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        services: sSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        products: pSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        orders: oSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        callbacks: cbSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        reviews: rSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        auditLogs,
      });
    } catch (err) {
      console.error("Admin data load failed:", err);
      setError("Could not load some admin records. Check Firestore permissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUpdateStatus = async (booking, status) => {
    setBusyId(booking.id);
    setError("");
    setNotice("");
    try {
      await setBookingStatus(booking, status);
      await recordAuditLog({
        action: `booking.${status}`,
        targetCollection: "bookings",
        targetId: booking.id,
        summary: `${booking.customerName || "Customer"} (${booking.date} ${booking.time}) -> ${status}`,
      });
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === booking.id ? { ...b, status } : b
        ),
      }));
      setNotice(`Appointment updated to ${status}.`);
    } catch (err) {
      console.error("Status update error:", err);
      setError("Could not update appointment status.");
    } finally {
      setBusyId("");
    }
  };

  const handleReassignBarber = async (booking, newBarber) => {
    setBusyId(booking.id);
    setError("");
    setNotice("");
    try {
      const updated = await reassignBookingBarber(booking, newBarber);
      await recordAuditLog({
        action: "booking.reassign",
        targetCollection: "bookings",
        targetId: booking.id,
        summary: `Reassigned ${booking.date} ${booking.time} to ${newBarber.name}`,
      });
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === booking.id ? updated : b)),
      }));
      setNotice(`Appointment reassigned to ${newBarber.name}.`);
      return true;
    } catch (err) {
      if (err instanceof SlotTakenError || err?.message === "SLOT_TAKEN") {
        setError(`${newBarber.name} is already booked at that date and time.`);
      } else {
        console.error("Reassign error:", err);
        setError("Could not reassign appointment.");
      }
      return false;
    } finally {
      setBusyId("");
    }
  };

  return (
    <DashboardShell
      roleLabel="Administrator"
      items={NAV_ITEMS}
      active={section}
      onSelect={setSection}
    >
      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      {loading ? (
        <Spinner label="Loading business data" />
      ) : (
        <>
          {section === "overview" && (
            <AdminOverview
              bookings={data.bookings}
              customers={data.customers}
              barbers={data.barbers}
              onConfirmBooking={(b) => handleUpdateStatus(b, "confirmed")}
              busyId={busyId}
              onNavigate={setSection}
            />
          )}
          {section === "appointments" && (
            <AdminAppointments
              bookings={data.bookings}
              barbers={data.barbers}
              onUpdateStatus={handleUpdateStatus}
              onReassignBarber={handleReassignBarber}
              busyId={busyId}
            />
          )}
          {section === "analytics" && (
            <Suspense fallback={<Spinner label="Loading analytics" />}>
              <AdminAnalytics
                bookings={data.bookings}
                orders={data.orders}
                customers={data.customers}
                barbers={data.barbers}
              />
            </Suspense>
          )}
          {section === "customers" && (
            <AdminCustomers
              customers={data.customers}
              bookings={data.bookings}
            />
          )}
          {section === "barbers" && (
            <AdminBarbers barbers={data.barbers} onRefresh={loadAll} />
          )}
          {section === "services" && (
            <AdminServices services={data.services} onRefresh={loadAll} />
          )}
          {section === "products" && (
            <AdminProducts products={data.products} onRefresh={loadAll} />
          )}
          {section === "orders" && (
            <AdminOrders orders={data.orders} onRefresh={loadAll} />
          )}
          {section === "callbacks" && (
            <AdminCallbacks callbacks={data.callbacks} onRefresh={loadAll} />
          )}
          {section === "reviews" && (
            <AdminReviewsView reviews={data.reviews} onRefresh={loadAll} />
          )}
          {section === "audit" && <AdminAuditLogs logs={data.auditLogs} />}
        </>
      )}
    </DashboardShell>
  );
}
