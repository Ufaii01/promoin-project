import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAuth } from "./AuthContext";

/** Halaman khusus user yang login (dan admin jika `admin`). Belum login → ke /masuk?next=... */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <div className="container page"><div className="skeleton" style={{ height: 240 }} aria-label="Memuat" /></div>;
  if (!user) return <Navigate to={`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (admin && user.role !== "ADMIN") return <Navigate to="/" replace />;
  return <>{children}</>;
}
