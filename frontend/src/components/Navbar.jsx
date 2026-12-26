import { useEffect, useId, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ProfileMenu from "./ProfileMenu";
import { getDashboardPath, getNavigation, isNavigationActive } from "../config/navigation";
import "../styles/design-system.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileId = useId();
  const links = getNavigation(user);

  useEffect(() => { setMobileOpen(false); }, [location.pathname, location.search]);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (e) => { if (e.key === "Escape") setMobileOpen(false); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [mobileOpen]);

  async function handleLogout() {
    await logout();
    setMobileOpen(false);
    navigate("/login", { replace: true });
  }

  function navLinks() {
    return links.map(({ label, to }) => {
      const active = isNavigationActive(location.pathname, to);
      return (
        <Link key={to} to={to} className={`ps-nav-link${active ? " is-active" : ""}`}
          aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)}>
          {label}
        </Link>
      );
    });
  }

  return (
    <header className="ps-header">
      <div className="ps-navbar">
        <Link to={user ? getDashboardPath(user.role) : "/"} className="ps-brand">
          <span className="ps-brand-icon"><CalendarDays size={22} aria-hidden="true" /></span>
          <span>Play<span className="ps-brand-accent">Slot</span></span>
        </Link>
        <nav className="ps-desktop-nav" aria-label="Main navigation">{navLinks()}</nav>
        <div className="ps-nav-actions">
          {user ? <ProfileMenu user={user} onLogout={handleLogout} /> : (
            <div className="ps-desktop-auth">
              <Link className="ps-nav-link" to="/login">Login</Link>
              <Link className="ps-primary-button" to="/register">Register</Link>
            </div>
          )}
          <button type="button" className="ps-mobile-toggle" aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            aria-controls={mobileId} aria-expanded={mobileOpen} onClick={() => setMobileOpen((v) => !v)}>
            {mobileOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>
      <nav id={mobileId} className="ps-mobile-nav" aria-label="Mobile navigation" hidden={!mobileOpen}>
        {navLinks()}
        {!user && <>
          <Link className="ps-nav-link" to="/login" onClick={() => setMobileOpen(false)}>Login</Link>
          <Link className="ps-primary-button" to="/register" onClick={() => setMobileOpen(false)}>Register</Link>
        </>}
      </nav>
    </header>
  );
}
