import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import churchLogo from "../assets/church-logo.png";
import "./Header.css";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const links = [
    { name: "Home", path: "/", end: true },
    { name: "About", path: "/about" },
    { name: "Ministries", path: "/ministries" },
    { name: "Events", path: "/events" },
    { name: "Live", path: "/live" },
    { name: "Sermons", path: "/sermons" },
    { name: "News", path: "/news" },
  ];

  return (
    <header className="church-header">
      <div className="header-container">
        {/* CHURCH LOGO AND NAME */}
        <Link
          to="/"
          className="church-brand"
          onClick={closeMenu}
        >
          <span className="church-emblem">
            <img
              src={churchLogo}
              alt="Grace Love International Ministries logo"
              className="church-emblem-image"
            />
          </span>

          <span
            className="church-brand-divider"
            aria-hidden="true"
          />

          <span className="church-brand-name">
            <span className="church-brand-main">
              GRACE LOVE
            </span>

            <span className="church-brand-subtitle">
              INTERNATIONAL MINISTRIES
            </span>
          </span>
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          className="header-menu-toggle"
          type="button"
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
          aria-label={
            menuOpen ? "Close navigation" : "Open navigation"
          }
          aria-expanded={menuOpen}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        {/* NAVIGATION */}
        <nav
          className={`church-navigation ${
            menuOpen ? "navigation-open" : ""
          }`}
        >
          {links.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.end}
              onClick={closeMenu}
              className={({ isActive }) =>
                `church-nav-link ${
                  isActive ? "active" : ""
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}

          <Link
            to="/visit"
            className="header-visit-button"
            onClick={closeMenu}
          >
            Plan Your Visit
          </Link>
        </nav>
      </div>
    </header>
  );
}
