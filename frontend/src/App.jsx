import { useEffect, useState } from "react";
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { api } from "./api.js";
import Dashboard from "./pages/Dashboard.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Users from "./pages/Users.jsx";

const THEME_STORAGE_KEY = "peopledesk-theme";

function ProtectedLayout({ user, onLogout, onToggleTheme, theme, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className={`app-shell${theme === "dark" ? " theme-dark" : ""}`}>
      <header className="topbar">
        <NavLink className="brand" to="/dashboard">
          <span className="brand-mark">P</span>
          <span>People<span className="brand-light">Desk</span></span>
        </NavLink>
        <div className="topbar-right">
          <div className="account-chip">
            <span className="account-avatar" aria-hidden="true">{user.email.charAt(0).toUpperCase()}</span>
            <span className="signed-in">
              <span className="account-caption">Signed in as</span>
              <strong>{user.email}</strong>
            </span>
          </div>
          <button
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-pressed={theme === "dark"}
            className="button button-quiet theme-toggle"
            onClick={onToggleTheme}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            type="button"
          >
            {theme === "dark" ? (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.5 8.5 0 1 0 20.2 15.2Z" />
              </svg>
            )}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
          <span className="topbar-divider" aria-hidden="true" />
          <button className="button button-quiet header-logout" onClick={onLogout} type="button">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M10 17l5-5-5-5m5 5H3m9-9h5a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-5" />
            </svg>
            <span>Log out</span>
          </button>
        </div>
      </header>
      <main className="page-content">{children}</main>
      <footer className="footer">PeopleDesk <span>·</span> User administration</footer>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [theme, setTheme] = useState(() =>
    window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light",
  );
  const navigate = useNavigate();

  useEffect(() => {
    api.me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setCheckingSession(false));
  }, []);

  useEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  async function handleLogout() {
    try {
      await api.logout();
      setUser(null);
      navigate("/login", { replace: true });
    } catch (error) {
      window.alert(`Could not log out: ${error.message}`);
    }
  }

  function toggleTheme() {
    setTheme((current) => current === "light" ? "dark" : "light");
  }

  if (checkingSession) {
    return <div className="loading-screen">Loading your workspace…</div>;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <Login onLogin={setUser} />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/dashboard" replace /> : <Register onRegister={setUser} />}
      />
      <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedLayout user={user} onLogout={handleLogout} onToggleTheme={toggleTheme} theme={theme}>
            <Dashboard />
          </ProtectedLayout>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedLayout user={user} onLogout={handleLogout} onToggleTheme={toggleTheme} theme={theme}>
            <Users />
          </ProtectedLayout>
        }
      />
      <Route
        path="/users/new"
        element={
          <ProtectedLayout user={user} onLogout={handleLogout} onToggleTheme={toggleTheme} theme={theme}>
            <Users />
          </ProtectedLayout>
        }
      />
      <Route
        path="/users/:id/edit"
        element={
          <ProtectedLayout user={user} onLogout={handleLogout} onToggleTheme={toggleTheme} theme={theme}>
            <Users />
          </ProtectedLayout>
        }
      />
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
