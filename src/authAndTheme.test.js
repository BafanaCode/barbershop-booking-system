import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import fs from "fs";
import path from "path";
import App from "./App";
import { ThemeProvider, THEME_STORAGE_KEY } from "./context/ThemeContext";
import { ThemeToggle } from "./components/ui";

jest.mock("react-router-dom", () => {
  const React = require("react");
  const RouterContext = React.createContext({
    pathname: "/",
    state: null,
    navigate: () => {},
  });

  function BrowserRouter({ children }) {
    const [loc, setLoc] = React.useState({
      pathname: global.location.pathname || "/",
      state: global.history.state || null,
    });
    const navigate = React.useCallback((to, opts = {}) => {
      const next = { pathname: to, state: opts.state || null };
      global.history.pushState(next.state, "", to);
      setLoc(next);
    }, []);
    return (
      <RouterContext.Provider value={{ ...loc, navigate }}>
        {children}
      </RouterContext.Provider>
    );
  }

  function Routes({ children }) {
    const { pathname } = React.useContext(RouterContext);
    const list = React.Children.toArray(children);
    const exact = list.find((c) => c.props.path === pathname);
    const fallback = list.find((c) => c.props.path === "*");
    const match = exact || fallback;
    return match ? match.props.element : null;
  }

  function Route() {
    return null;
  }

  function Navigate({ to, state }) {
    const { navigate } = React.useContext(RouterContext);
    React.useEffect(() => {
      navigate(to, { replace: true, state });
    }, [to, state, navigate]);
    return null;
  }

  function Link({ to, children, ...rest }) {
    const { navigate } = React.useContext(RouterContext);
    return (
      <a
        href={to}
        onClick={(e) => {
          e.preventDefault();
          navigate(to);
        }}
        {...rest}
      >
        {children}
      </a>
    );
  }

  return {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Link,
    useNavigate: () => React.useContext(RouterContext).navigate,
    useLocation: () => {
      const { pathname, state } = React.useContext(RouterContext);
      return { pathname, state };
    },
  };
}, { virtual: true });

// Mock child heavy pages for fast, deterministic route-guard testing
jest.mock("./components/PublicHome", () => () => <div>PUBLIC_HOME_PAGE</div>);
jest.mock("./components/customer/CustomerPortal", () => {
  const { useState } = require("react");
  return function MockCustomerPortal() {
    const [note, setNote] = useState("fresh");
    return (
      <div>
        <span>CUSTOMER_PORTAL_PAGE</span>
        <button type="button" onClick={() => setNote("mutated")}>
          Mutate:{note}
        </button>
      </div>
    );
  };
});
jest.mock("./components/barber/BarberApp", () => () => <div>BARBER_DASHBOARD_PAGE</div>);
jest.mock("./components/admin/AdminApp", () => () => <div>ADMIN_DASHBOARD_PAGE</div>);

const mockUseAuth = jest.fn();
jest.mock("./context/AuthContext", () => ({
  useAuth: () => mockUseAuth(),
  AuthProvider: ({ children }) => <>{children}</>,
}));

const mockCreateUser = jest.fn();
const mockUpdateProfile = jest.fn();
const mockSignOut = jest.fn();
const mockSignIn = jest.fn();
jest.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: (...a) => mockCreateUser(...a),
  updateProfile: (...a) => mockUpdateProfile(...a),
  signOut: (...a) => mockSignOut(...a),
  signInWithEmailAndPassword: (...a) => mockSignIn(...a),
  sendPasswordResetEmail: jest.fn(),
  browserSessionPersistence: "SESSION",
  getAuth: jest.fn(),
  initializeAuth: jest.fn(),
  setPersistence: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));

const mockSetDoc = jest.fn();
const mockDoc = jest.fn((_db, col, id) => ({ col, id }));
jest.mock("firebase/firestore", () => ({
  doc: (...a) => mockDoc(...a),
  setDoc: (...a) => mockSetDoc(...a),
  serverTimestamp: () => "SERVER_TS",
  getDoc: jest.fn(),
  getFirestore: jest.fn(),
}));

jest.mock("./firebase", () => ({
  auth: { currentUser: null },
  db: {},
  storage: {},
  isFirebaseAvailable: true,
}));

function renderAt(url, authValue) {
  cleanup();
  global.history.pushState({}, "", url);
  mockUseAuth.mockReturnValue(authValue);
  return render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
}

describe("Route Guards & Role-Based Access", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test("unauthenticated users cannot access /admin, /home, or /barber", () => {
    renderAt("/admin", { loading: false, user: null, role: null, profile: null, refresh: jest.fn() });
    expect(screen.queryByText("ADMIN_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(screen.getByText(/Staff sign in/i)).toBeInTheDocument();

    renderAt("/home", { loading: false, user: null, role: null, profile: null, refresh: jest.fn() });
    expect(screen.queryByText("CUSTOMER_PORTAL_PAGE")).not.toBeInTheDocument();
    expect(screen.getByText(/Welcome back/i)).toBeInTheDocument();

    renderAt("/barber", { loading: false, user: null, role: null, profile: null, refresh: jest.fn() });
    expect(screen.queryByText("BARBER_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(screen.getByText(/Staff sign in/i)).toBeInTheDocument();
  });

  test("loading auth state never temporarily exposes protected dashboards", () => {
    renderAt("/admin", { loading: true, user: null, role: null, profile: null, refresh: jest.fn() });
    expect(screen.queryByText("ADMIN_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(screen.getByText(/Verifying session/i)).toBeInTheDocument();
  });

  test("authenticated customer cannot access /admin or /barber", async () => {
    const customerAuth = {
      loading: false,
      user: { uid: "cust-1", email: "c@example.com" },
      role: "customer",
      profile: { role: "customer" },
      refresh: jest.fn(),
    };

    renderAt("/admin", customerAuth);
    expect(screen.queryByText("ADMIN_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(await screen.findByText("CUSTOMER_PORTAL_PAGE")).toBeInTheDocument();

    renderAt("/barber", customerAuth);
    expect(screen.queryByText("BARBER_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(await screen.findByText("CUSTOMER_PORTAL_PAGE")).toBeInTheDocument();
  });

  test("authenticated barber cannot access /admin", async () => {
    renderAt("/admin", {
      loading: false,
      user: { uid: "barb-1", email: "b@barberz.com" },
      role: "barber",
      profile: { role: "barber" },
      refresh: jest.fn(),
    });
    expect(screen.queryByText("ADMIN_DASHBOARD_PAGE")).not.toBeInTheDocument();
    expect(await screen.findByText("BARBER_DASHBOARD_PAGE")).toBeInTheDocument();
  });

  test("authenticated admin accesses /admin", async () => {
    renderAt("/admin", {
      loading: false,
      user: { uid: "adm-1", email: "admin@barberz.com" },
      role: "admin",
      profile: { role: "admin" },
      refresh: jest.fn(),
    });
    expect(await screen.findByText("ADMIN_DASHBOARD_PAGE")).toBeInTheDocument();
  });

  test("switching authenticated UID resets mounted dashboard state", async () => {
    global.history.pushState({}, "", "/home");
    mockUseAuth.mockReturnValue({
      loading: false,
      user: { uid: "cust-A" },
      role: "customer",
      profile: { role: "customer" },
      refresh: jest.fn(),
    });

    const { rerender } = render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );
    fireEvent.click(await screen.findByText("Mutate:fresh"));
    expect(screen.getByText("Mutate:mutated")).toBeInTheDocument();

    // Switch to a different customer UID
    mockUseAuth.mockReturnValue({
      loading: false,
      user: { uid: "cust-B" },
      role: "customer",
      profile: { role: "customer" },
      refresh: jest.fn(),
    });
    rerender(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );
    expect(await screen.findByText("Mutate:fresh")).toBeInTheDocument();
  });
});

describe("Customer Registration Flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDoc.mockImplementation((_db, col, id) => ({ col, id }));
  });

  test("creates customer profile, signs out, and redirects to /login with success message", async () => {
    mockCreateUser.mockResolvedValue({ user: { uid: "new-uid-1" } });
    mockUpdateProfile.mockResolvedValue();
    mockSetDoc.mockResolvedValue();
    mockSignOut.mockResolvedValue();

    renderAt("/signup", {
      loading: false,
      user: null,
      role: null,
      profile: null,
      refresh: jest.fn(),
    });

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: "Thabo Mokoena" } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: "thabo@example.com" } });
    fireEvent.change(screen.getByLabelText(/Phone number/i), { target: { value: "0821234567" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: "StrongPass1" } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: "StrongPass1" } });
    fireEvent.click(screen.getByRole("button", { name: /Create account/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        { col: "users", id: "new-uid-1" },
        expect.objectContaining({
          fullName: "Thabo Mokoena",
          email: "thabo@example.com",
          role: "customer",
        })
      );
    });

    expect(mockSignOut).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByText(/Your account has been created\. Please sign in to continue\./i)).toBeInTheDocument();
    });
    expect(screen.queryByText("CUSTOMER_PORTAL_PAGE")).not.toBeInTheDocument();
  });

  test("registration error shows error alert and never shows false success", async () => {
    mockCreateUser.mockRejectedValue({ code: "auth/email-already-in-use" });

    renderAt("/signup", {
      loading: false,
      user: null,
      role: null,
      profile: null,
      refresh: jest.fn(),
    });

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: "Thabo Mokoena" } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: "thabo@example.com" } });
    fireEvent.change(screen.getByLabelText(/Phone number/i), { target: { value: "0821234567" } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: "StrongPass1" } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: "StrongPass1" } });
    fireEvent.click(screen.getByRole("button", { name: /Create account/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/already exists/i);
    });
    expect(screen.queryByText(/Your account has been created/i)).not.toBeInTheDocument();
  });
});

describe("Theme Switching, Persistence & Session Config", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  test("ThemeToggle updates data-theme immediately and persists to localStorage", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: /Switch to dark mode/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /Switch to light mode/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  test("service cards use theme-aware light/dark tokens and firebase uses browserSessionPersistence", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/styles/app.css"), "utf8");
    expect(css).toMatch(/\.svc\s*\{[^}]*background:\s*var\(--card\);[^}]*color:\s*var\(--text\)/);
    expect(css).toMatch(/\.section--ink\s+\.svc\s*\{[^}]*background:\s*var\(--ink-2\);[^}]*color:\s*var\(--on-ink\)/);

    const fb = fs.readFileSync(path.join(process.cwd(), "src/firebase.js"), "utf8");
    expect(fb).toContain("browserSessionPersistence");
  });
});
