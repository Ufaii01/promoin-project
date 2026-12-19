import { Bell, CalendarDays, Columns3, Home, LogIn } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useNotifications } from "../notifications/NotificationContext";
import { UserMenu } from "./UserMenu";
import "./navbar.css";

const links = [
  { to: "/", label: "Beranda", icon: Home, end: true },
  { to: "/kalender", label: "Kalender", icon: CalendarDays, end: false },
  { to: "/bandingkan", label: "Bandingkan", icon: Columns3, end: false },
];

export function Navbar() {
  const { user, initializing, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const hasUnread = unreadCount > 0;
  const loginHref = location.pathname === "/masuk" ? "/masuk" : `/masuk?next=${encodeURIComponent(location.pathname + location.search)}`;

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner glass">
          <Link to="/" className="brand-logo" aria-label="Promoin, ke beranda">
            <span className="brand-mark" aria-hidden="true">P</span>
            <span>Promoin</span>
          </Link>

          <nav className="nav-links" aria-label="Menu utama">
            {links.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className="nav-link">
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            <Link to="/notifikasi" className="btn btn-bell btn-icon nav-bell" aria-label={hasUnread ? "Notifikasi, ada yang belum dibaca" : "Notifikasi"}>
              <Bell size={20} aria-hidden="true" />
              {hasUnread && <span className="unread-dot" aria-hidden="true" />}
            </Link>
            {user ? (
              <UserMenu user={user} onSignOut={signOut} />
            ) : (
              !initializing && (
                <Link to={loginHref} className="btn btn-primary">
                  <LogIn size={18} aria-hidden="true" />
                  <span>Masuk</span>
                </Link>
              )
            )}
          </div>
        </div>
      </header>

      {/* Menu bawah untuk HP */}
      <nav className="tabbar glass" aria-label="Menu utama">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="tab-link">
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
