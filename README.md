# BarberZ — Barbershop Booking & Operations Platform

A full-stack barbershop booking, retail, and business management platform built with React, Firebase, Recharts, and Leaflet for a South African barbershop (Kimberley, Northern Cape).

![React](https://img.shields.io/badge/React-19.1.1-15140f?logo=react&logoColor=cfae67)
![Firebase](https://img.shields.io/badge/Firebase-12.1.0-15140f?logo=firebase&logoColor=cfae67)
![React Router](https://img.shields.io/badge/React_Router-7.8.0-15140f?logo=reactrouter&logoColor=cfae67)
![Recharts](https://img.shields.io/badge/Recharts-3.11.3-15140f)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-15140f?logo=leaflet&logoColor=cfae67)

Repository: [https://github.com/BafanaCode/barbershop-booking-system](https://github.com/BafanaCode/barbershop-booking-system)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Screenshots and Application Preview](#screenshots-and-application-preview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture and Project Structure](#architecture-and-project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Firebase Configuration and Security](#firebase-configuration-and-security)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Deployment Guide](#deployment-guide)
- [Limitations and Future Improvements](#limitations-and-future-improvements)
- [Contribution and License](#contribution-and-license)

---

## Project Overview

BarberZ replaces manual appointment scheduling and disconnected spreadsheets with a single web platform backed by Firebase Authentication and Cloud Firestore. It supports South African Rand (`ZAR`) currency formatting, atomic double-booking prevention, role-based dashboards, PDF receipts, and live operational analytics.

### Intended Users

- **Customers:** Browse services and barber profiles, book appointments with real-time slot availability, download PDF appointment and order receipts, reserve grooming products for shop collection, submit reviews on completed visits, request callbacks, and locate the shop on an interactive map.
- **Barbers:** View their daily schedule and upcoming appointments assigned to their account (`barberUid`), confirm or complete appointments, cancel bookings (releasing slot locks), and review their appointment history and completed service value.
- **Administrators:** Manage appointments (confirm, complete, cancel, and atomically reassign barbers), customers, barber profiles (including Firebase Auth UID linking and safe deactivation), services, products, shop orders, callback requests, customer reviews, Recharts analytics, and an immutable activity audit log.

---

## Screenshots and Application Preview

Application screenshots are not currently included in this repository. Once captured from a running build, add them under `docs/screenshots/` and embed them here:

- `docs/screenshots/public-homepage.png` — Public homepage, service menu, and Leaflet store locator
- `docs/screenshots/customer-booking.png` — Customer portal booking flow and slot availability
- `docs/screenshots/barber-dashboard.png` — Barber daily schedule and appointment actions
- `docs/screenshots/admin-analytics.png` — Administrator Recharts analytics and management console

---

## Features

### Public Website & Authentication
- **Editorial Public Homepage ([PublicHome.js](src/components/PublicHome.js)):** Hero section, shop overview, service catalogue with ZAR pricing, barber profiles, verified customer reviews from Firestore, and an embedded Leaflet map with Google Maps directions.
- **Unified Authentication ([AuthPages.js](src/components/auth/AuthPages.js)):** Single customer sign-in (`/login`), registration (`/signup`), and discreet staff sign-in (`/staff`). Public registration creates `customer` accounts only, signs the new user out, and redirects to `/login` so users sign in explicitly.
- **Session Persistence ([firebase.js](src/firebase.js)):** Uses `browserSessionPersistence` so sessions persist across page refreshes within the active browser session without silently carrying over across separate browser sessions.

### Customer Portal ([CustomerPortal.js](src/components/customer/CustomerPortal.js))
- **Overview ([Overview.js](src/components/customer/Overview.js)):** Displays the next upcoming appointment, recent booking history, and quick actions.
- **Appointment Booking ([Booking.js](src/components/customer/Booking.js)):** Service, barber, date, and 30-minute slot selection backed by atomic Firestore transactions (`bookingSlots` locks) to prevent overlapping or concurrent double-bookings.
- **My Appointments ([MyAppointments.js](src/components/customer/MyAppointments.js)):** Upcoming and past/cancelled views, status badges, appointment cancellation (releasing slot locks), and PDF receipt downloads.
- **Services & Barbers ([ServicesView.js](src/components/customer/ServicesView.js)):** Full active service catalogue with one-click booking pre-selection and barber profiles.
- **Grooming Shop ([Shop.js](src/components/customer/Shop.js)):** Active product catalogue with stock checks (when stock is configured), shopping cart, collection order placement, order history, and PDF order receipts.
- **Reviews, Profile & Callbacks:** Verified review submission for completed appointments ([ReviewsView.js](src/components/customer/ReviewsView.js)), profile editing and password reset ([Profile.js](src/components/customer/Profile.js)), callback requests ([CallbackRequest.js](src/components/customer/CallbackRequest.js)), and store locator modal ([StoreLocator.js](src/components/StoreLocator.js)).

### Barber Dashboard ([BarberApp.js](src/components/barber/BarberApp.js))
- **Today & Upcoming Schedules:** Real-time `onSnapshot` listener scoped strictly to `where("barberUid", "==", user.uid)`, showing start–end times, customer contact details, and status transitions (`Confirm`, `Complete`, `Cancel`).
- **History & Profile:** Searchable completed/cancelled history with total completed service value in ZAR, plus read-only barber profile linked via Auth UID.

### Administrator Console ([AdminApp.js](src/components/admin/AdminApp.js))
- **Overview & Appointments ([AdminOverview.js](src/components/admin/AdminOverview.js), [AdminAppointments.js](src/components/admin/AdminAppointments.js)):** Live metrics, pending confirmation queue, search/filter/sort across all appointments, status updates, PDF receipts, and atomic barber reassignment.
- **Recharts Analytics & Reports ([AdminAnalytics.js](src/components/admin/AdminAnalytics.js)):** Interactive charts for revenue/value trends, appointments vs cancellations, completed value by service, barber workload, status distribution, and customer activity with `7d` / `30d` / `90d` / `This year` / `Custom` date filters (`Africa/Johannesburg` timezone), CSV export, and print support.
- **Catalogues, Operations & Audit Log ([AdminCatalogs.js](src/components/admin/AdminCatalogs.js), [AdminOperations.js](src/components/admin/AdminOperations.js)):**
  - Read-only customer directory, barber CRUD + Auth UID linking + safe deactivation, service CRUD + unpublished South African market draft imports ([marketCatalogDrafts.js](src/constants/marketCatalogDrafts.js)), product CRUD + stock warnings + draft imports.
  - Order status and payment status management, callback request tracking, review moderation, and an immutable `auditLogs` activity feed.

### Cross-Cutting Capabilities
- **PDF Receipts ([pdfReceipt.js](src/utils/pdfReceipt.js)):** Generates appointment and order PDF receipts using `jsPDF` from re-read Firestore documents.
- **ZAR Currency Utilities ([currency.js](src/utils/currency.js)):** Consistent `en-ZA` / `ZAR` (`R150`, `R1,000`) formatting and legacy price parsing.
- **Dark & Light Mode ([ThemeContext.js](src/context/ThemeContext.js), [app.css](src/styles/app.css)):** Theme toggle across all views, persisted in `localStorage` with an anti-flash inline script in [public/index.html](public/index.html) and theme-aware Recharts styling.

---

## Technology Stack

| Layer | Technology | Role in BarberZ |
| --- | --- | --- |
| UI Framework | React (`^19.1.1`), React DOM (`^19.1.1`) | Component-based SPA UI |
| Build Tooling | Create React App (`react-scripts` `5.0.1`) | Dev server, Jest runner, ESLint, production bundling |
| Routing | React Router (`react-router-dom` `^7.8.0`) | Public routes and role-guarded portals (`/home`, `/barber`, `/admin`) |
| Backend & Auth | Firebase (`^12.1.0`) | Firebase Authentication, Cloud Firestore, Firebase Storage rules |
| Charts | Recharts (`^3.11.3`) | Admin revenue, appointment, service, barber, and customer charts |
| Maps | Leaflet (`^1.9.4`), React Leaflet (`^5.0.0`) | Interactive Kimberley store locator and OpenStreetMap tiles |
| PDF Generation | jsPDF (`^3.0.3`) | Client-side appointment and order PDF receipts |
| Icons | Lucide React (`^1.94.0`) | Consistent UI iconography |
| Testing | Jest, React Testing Library (`^16.3.0`), `@firebase/rules-unit-testing` (`^5.0.2`) | Unit/component tests and Firestore Emulator security rules tests |

---

## Architecture and Project Structure

```text
barberzreact/
├── .env.example                    # Environment variable template (no secrets)
├── .firebaserc                     # Firebase project alias (barberz-eaaa8)
├── firebase.json                   # Firestore rules, indexes, and emulator config
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Composite Firestore indexes (bookingSlots)
├── storage.rules                   # Firebase Storage security rules
├── package.json                    # Dependencies and CRA scripts
├── public/
│   ├── index.html                  # App shell + anti-flash theme script
│   └── images/                     # Optimised service, product, and hero images
└── src/
    ├── App.js                      # Route definitions and RequireRole guard
    ├── firebase.js                 # Firebase init with browserSessionPersistence
    ├── index.js                    # ThemeProvider + AuthProvider root mount
    ├── components/
    │   ├── DashboardShell.js       # Shared sidebar shell for barber & admin
    │   ├── PublicHome.js           # Public landing page
    │   ├── StoreLocator.js         # Interactive Leaflet store locator modal
    │   ├── ui.js                   # Reusable buttons, inputs, tables, modals, ThemeToggle
    │   ├── auth/AuthPages.js       # Login, StaffLogin, Signup
    │   ├── customer/               # CustomerPortal, Booking, Overview, MyAppointments, ServicesView, Shop, ReviewsView, Profile, CallbackRequest
    │   ├── barber/BarberApp.js     # Barber daily schedule, history, and profile
    │   └── admin/                  # AdminApp, AdminOverview, AdminAppointments, AdminAnalytics, AdminCatalogs, AdminOperations
    ├── constants/
    │   └── marketCatalogDrafts.js  # Unpublished SA market service & product draft proposals
    ├── context/
    │   ├── AuthContext.js          # Auth state listener, role resolution, race-condition guard
    │   └── ThemeContext.js         # Light/dark theme state and persistence
    ├── hooks/
    │   └── useCatalog.js           # Firestore catalogue hooks (services, barbers, reviews)
    ├── styles/
    │   └── app.css                 # Design tokens, light/dark themes, responsive layout
    ├── utils/
    │   ├── analytics.js            # Date ranges, financial metrics, Recharts series, CSV export
    │   ├── auditLog.js             # Admin audit log writer
    │   ├── auth.js                 # Role routing, legacy fallback, logout cleanup
    │   ├── bookingService.js       # Transactional booking creation, cancellation, reassignment
    │   ├── bookingUtils.js         # 30-min slot cell IDs, overlap detection, SA date helpers
    │   ├── currency.js             # ZAR formatting and amount parsing
    │   ├── images.js               # Image manifest and Unsplash attribution credits
    │   ├── pdfReceipt.js           # jsPDF appointment and order receipt generators
    │   └── shopData.js             # Shop coordinates, slot times, fallback catalogue, statuses
    ├── App.test.js                 # Unit tests (ZAR, slots, analytics, PDF, auth helpers)
    ├── authAndTheme.test.js        # Route-guard, registration, and theme component tests
    ├── securityConfig.test.js      # Rules invariants and env-hygiene tests
    └── emulatorRules.test.js       # Firestore Emulator security rules test suite
```

### Role-Based Access & Booking Flow

```mermaid
flowchart LR
  User["Browser User"] --> Auth["Firebase Auth (Session Persistence)"]
  Auth --> Context["AuthContext -> users/{uid} (or legacy customers/{uid})"]
  Context -->|"role: customer"| Customer["/home CustomerPortal"]
  Context -->|"role: barber"| Barber["/barber BarberApp"]
  Context -->|"role: admin"| Admin["/admin AdminApp"]
  Customer -->|"runTransaction"| Firestore["Cloud Firestore (bookings + bookingSlots)"]
  Barber -->|"barberUid == uid"| Firestore
  Admin -->|"isAdmin() + auditLogs"| Firestore
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** (v18+ recommended; tested on v26.15.1) and **npm**
- **Java JDK 11+** and **Firebase CLI** (`npm install -g firebase-tools`) — required only if running local Firestore Emulator tests

### 2. Clone the Repository
```powershell
git clone https://github.com/BafanaCode/barbershop-booking-system.git
cd barbershop-booking-system
```

### 3. Install Dependencies
```powershell
npm install
```

### 4. Configure Environment Variables
Copy `.env.example` to `.env` and populate your Firebase project values (see [Environment Variables](#environment-variables)).

### 5. Start the Development Server
```powershell
npm start
```
The app runs at `http://localhost:3000` by default.

### 6. Build for Production
```powershell
npm run build
```
Outputs the production bundle to `build/`.

---

## Environment Variables

Create a `.env` file in the repository root based on [.env.example](.env.example):

```env
REACT_APP_FIREBASE_API_KEY=your_firebase_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
REACT_APP_FIREBASE_APP_ID=your_firebase_app_id
REACT_APP_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

Optional shop display variables used in [shopData.js](src/utils/shopData.js):
- `REACT_APP_SHOP_PHONE` — Shop telephone number (omitted from UI when unset)
- `REACT_APP_SHOP_EMAIL` — Shop email address
- `REACT_APP_SHOP_HOURS` — Opening hours text (defaults to `9:00 AM – 5:00 PM` on the homepage)

**Security Note:** `.env` is listed in [.gitignore](.gitignore) and must never be committed to Git. Never place Firebase Admin SDK credentials or service-account JSON files in the repository. For production hosting (e.g., Vercel), configure all `REACT_APP_FIREBASE_*` variables in the host's Environment Variables settings.

---

## Firebase Configuration and Security

Security is enforced server-side in [firestore.rules](firestore.rules) and [storage.rules](storage.rules), with composite indexes in [firestore.indexes.json](firestore.indexes.json):

- **User Roles & Privilege Protection:** Public `users/{userId}` creation is restricted to `role == 'customer'`. Users can only update `fullName`, `phone`, and `updatedAt` on their own profile, and cannot alter `role` or `memberSince`. Legacy `customers/{userId}` is read-only for owners and writable only by admins.
- **Booking & Multi-Slot Integrity:** `bookings` `create` validates that `service.id` exists in `services/{serviceId}` (`active != false`, `archived != true`), matches the stored service `name`, `duration`, `durationMin`, and `price`, and atomically creates up to 6 corresponding `bookingSlots` lock documents (`existsAfter` / `getAfter`). Each `bookingSlots` lock enforces `slotId in getAfter(...).data.slotIds` and `allow update: if false`.
- **Order & Payment Integrity:** `orders` `create` supports 1–10 line items, verifies each `productId` exists and is active in `products`, verifies `price`, `name`, integer `quantity` (`1..50`), exact `total`, `status == 'pending'`, and `paymentStatus == 'unpaid'`. Only admins can update order or payment status.
- **Audit Logs:** `auditLogs` can be read and created only by admins (`actorUid == request.auth.uid`) and cannot be updated or deleted (`allow update, delete: if false`).
- **Storage Rules ([storage.rules](storage.rules)):** Restricts `orders/{orderId}/{fileName}` reads to admins or the order's `customerId`, and restricts writes on `orders/` and `products/` to admins with a `< 5 MB` limit and `image/*` or `application/pdf` content types.
- **Deployment Status:** Rules and indexes in this repository have been validated locally against the Firestore Emulator and are **not automatically deployed** to production. Storage Emulator tests have **not** been executed because Firebase Storage billing is not enabled on the project.

---

## Testing and Quality Assurance

Run all checks from the project root in PowerShell:

### ESLint
```powershell
npx eslint src --max-warnings 0
```

### Unit, Component & Rule-Invariant Tests (Jest + React Testing Library)
```powershell
$env:CI="true"; npm test -- --watchAll=false
```

### Firestore Security Rules Emulator Tests
Requires Java JDK 11+ on `PATH` and `firebase-tools`:
```powershell
firebase emulators:exec --only firestore "npx react-scripts test --watchAll=false --testPathPattern=emulatorRules"
```

### CI Production Build
```powershell
$env:CI="true"; npm run build
```

### Verified Test Status
- **ESLint (`npx eslint src --max-warnings 0`):** Passed (`0` warnings, `0` errors).
- **Jest Unit/Component/Config Suites:** `3` suites (`30` tests) passed ([App.test.js](src/App.test.js), [authAndTheme.test.js](src/authAndTheme.test.js), [securityConfig.test.js](src/securityConfig.test.js)); `emulatorRules.test.js` (`9` tests) is automatically skipped when `FIRESTORE_EMULATOR_HOST` is not set.
- **Firestore Emulator Suite ([emulatorRules.test.js](src/emulatorRules.test.js)):** `1` suite (`9` tests) passed against the local Firestore Emulator (`port 8080`), covering unauthenticated denial, customer role-escalation blocks, 6-slot booking locks, incomplete slot rejection, booking price/duration verification, cancellation and admin reassignment, barber scoping, 10-item order validation, 11-item rejection, and immutable audit logs.
- **Storage Emulator Tests:** Not run (Storage billing unavailable).
- **Production Build:** `CI=true npm run build` compiled successfully.

---

## Deployment Guide

1. **Deploy Firebase Security Rules & Indexes** (after reviewing changes):
   ```powershell
   firebase login
   firebase use barberz-eaaa8
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
2. **Configure Hosting (e.g., Vercel):**
   - Connect the GitHub repository in Vercel.
   - Set **Build Command** to `npm run build` and **Output Directory** to `build`.
   - Add all `REACT_APP_FIREBASE_*` environment variables (and optional `REACT_APP_SHOP_*` variables) in Vercel Project Settings.
   - For client-side React Router routes (`/login`, `/staff`, `/home`, `/barber`, `/admin`), configure an SPA rewrite to `/index.html` (e.g., via `vercel.json` rewrites) so direct refreshes on sub-routes do not return 404.
3. **Firebase Authentication Authorised Domains:**
   - Add your production domain(s) under **Firebase Console → Authentication → Settings → Authorised domains**.
4. **Post-Deployment Smoke Test:**
   - Verify all active services in Firestore `services` have clean numeric ZAR prices and no duplicates.
   - Confirm customer registration, sign-in, booking creation/cancellation, barber status updates, and admin management against production.

---

## Limitations and Future Improvements

### Current Limitations
- **Manual Payment Settlement:** There is no integrated online payment gateway; bookings and shop orders record `paymentStatus` manually via the Admin console.
- **No Server-Side Stock Deduction:** Because orders are created directly from the client under Firestore Rules (without Cloud Functions), `products/{id}.stock` is not atomically decremented on order placement to prevent overselling under concurrent checkouts.
- **Order Line-Item Cap:** Firestore Security Rules validate up to 10 line items per order (`n <= 10`) to remain within Firestore's 10-`get()` and 1,000-expression evaluation limits.
- **Storage Emulator Untested:** [storage.rules](storage.rules) was reviewed statically but not executed in a Storage Emulator because Storage billing is not enabled.
- **Legacy Firestore Services:** Three fallback services in [shopData.js](src/utils/shopData.js) (`Mustache Trim`, `Eyebrow Trim`, `Dye`) must exist as active documents in Firestore `services` before customers can book them under `validNewBooking()`.

### Planned Future Improvements
- Integrate a South African payment gateway (e.g., PayFast, Yoco, or Ozow) with Cloud Functions webhook verification.
- Move order placement and atomic stock deduction into a Firebase Cloud Function to support arbitrary cart sizes and concurrent inventory locking.
- Add route-level `React.lazy()` code splitting to reduce initial bundle size (`542.97 kB` gzipped).

---

## Contribution and License

This project is marked `"private": true` in [package.json](package.json) and currently has no `LICENSE` file in the repository. Contact the repository owner before redistributing or deploying externally.

For code changes:
1. Create a feature branch from `main`.
2. Ensure `npx eslint src --max-warnings 0`, Jest tests, Firestore Emulator rules tests, and `CI=true npm run build` pass before opening a pull request.
