import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi } from "../api/auth";
import { ApiError, tokenStore } from "../api/client";
import type { Session, User } from "../api/types";

interface AuthState {
  user: User | null;
  /** true selama profil awal dari token tersimpan sedang dimuat */
  initializing: boolean;
  signIn: (session: Session) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(() => tokenStore.get() !== null);

  useEffect(() => {
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(setUser)
      .catch((e) => {
        // Token kedaluwarsa atau akun dihapus: buang token. Error jaringan: biarkan, coba lagi nanti.
        if (e instanceof ApiError && e.status === 401) tokenStore.clear();
      })
      .finally(() => setInitializing(false));
  }, []);

  const signIn = useCallback((session: Session) => {
    tokenStore.set(session.token);
    setUser(session.user);
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, initializing, signIn, signOut }), [user, initializing, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}
