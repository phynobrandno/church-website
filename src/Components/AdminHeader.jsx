
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import churchLogo from "../assets/church-logo.png";
import "./AdminHeader.css";

export default function AdminHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();

  const navigationLinks = [
    { label: "Dashboard", path: "/admin/dashboard" },
    { label: "About", path: "/admin/about" },
    { label: "Events", path: "/admin/events" },
    { label: "Ministries", path: "/admin/ministries" },
    { label: "Live", path: "/admin/live" },
    { label: "Sermons", path: "/admin/sermons" },
    { label: "News", path: "/admin/news" },
    { label: "Plan Your Visit", path: "/admin/visit" },
  ];

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      closeMenu();
      navigate("/admin/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="admin-church-header">
      <div className="admin-header-container">
        <Link
          to="/admin/dashboard"
          className="admin-church-brand"
          onClick={closeMenu}
          aria-label="Go to admin dashboard"
        >
          <div className="admin-church-emblem">
            <img
              src={churchLogo}
              alt="Grace Love International Ministries logo"
              className="admin-church-emblem-image"
            />
          </div>

          <span className="admin-church-brand-divider" />

          <span className="admin-church-brand-name">
            <span className="admin-church-brand-main">GRACE LOVE</span>
            <span className="admin-church-brand-subtitle">
              INTERNATIONAL MINISTRIES
            </span>
          </span>
        </Link>

        <button
          type="button"
          className="admin-header-menu-toggle"
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label={
            menuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="admin-main-navigation"
        >
          {menuOpen ? "×" : "☰"}
        </button>

        <nav
          id="admin-main-navigation"
          className={`admin-church-navigation ${
            menuOpen ? "admin-navigation-open" : ""
          }`}
          aria-label="Admin navigation"
        >
          {navigationLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              className={({ isActive }) =>
                `admin-church-nav-link ${
                  isActive ? "admin-church-nav-active" : ""
                }`
              }
              onClick={closeMenu}
            >
              {item.label}
            </NavLink>
          ))}

          <Link
            to="/"
            className="admin-header-visit-button"
            onClick={closeMenu}
          >
            View Website <span aria-hidden="true">↗</span>
          </Link>

          <button
            type="button"
            className="admin-header-logout-button"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Signing out..." : "Logout"}
            {!loggingOut && <span aria-hidden="true"> ↗</span>}
          </button>
        </nav>
      </div>

      {logoutError && (
        <p className="admin-header-error" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  );
}
