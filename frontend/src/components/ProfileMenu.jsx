import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import { PROFILE_PATH } from "../config/navigation";

export default function ProfileMenu({ user, onLogout }) {
  const { avatarUrl } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const trigger = useRef(null);
  const menuId = useId();
  const location = useLocation();
  const name = user.fullName || user.email || "My account";

  useEffect(() => { setOpen(false); }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="ps-profile-menu">
      <button ref={trigger} type="button" className="ps-profile-trigger"
        aria-expanded={open} aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${name}`} onClick={() => setOpen((v) => !v)}>
        <Avatar name={name} src={avatarUrl} />
        <span className="ps-account-name">{name}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id={menuId} className="ps-dropdown">
          <div className="ps-dropdown-info">
            <strong>{name}</strong>
            <span>{user.email}</span>
            <span className="ps-role-label">{user.role}</span>
          </div>
          <Link to={PROFILE_PATH} onClick={() => setOpen(false)}>
            <UserRound size={17} aria-hidden="true" /> My Profile
          </Link>
          <button type="button" onClick={() => { setOpen(false); onLogout(); }}>
            <LogOut size={17} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
