import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { User } from "../api/types";

export function UserMenu({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="btn btn-ghost user-trigger" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        <span className="avatar" aria-hidden="true">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="user-name">{user.name.split(" ")[0]}</span>
        <ChevronDown size={16} aria-hidden="true" />
        <span className="sr-only">Menu akun</span>
      </button>
      {open && (
        <div className="user-dropdown glass glass-strong">
          <div className="user-dropdown-head">
            <strong>{user.name}</strong>
            <span className="muted">{user.email}</span>
          </div>
          {user.role === "ADMIN" && (
            <Link to="/admin" className="menu-item" onClick={() => setOpen(false)}>
              <LayoutDashboard size={18} aria-hidden="true" />
              Panel admin
            </Link>
          )}
          <button
            type="button"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            Keluar
          </button>
        </div>
      )}
    </div>
  );
}
