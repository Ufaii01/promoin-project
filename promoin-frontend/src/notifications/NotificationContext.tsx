import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { meApi } from "../api/me";
import { useAuth } from "../auth/AuthContext";

interface NotificationValue {
  unreadCount: number;
  refreshUnread: () => Promise<void>;
  decrementUnread: () => void;
  clearUnread: () => void;
}

const NotificationContext = createContext<NotificationValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      setUnreadCount(await meApi.unreadCount());
    } catch {
      // Abaikan jika gagal memuat hitungan.
    }
  }, [user]);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  const decrementUnread = useCallback(() => {
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const clearUnread = useCallback(() => {
    setUnreadCount(0);
  }, []);

  const value = useMemo<NotificationValue>(
    () => ({ unreadCount, refreshUnread, decrementUnread, clearUnread }),
    [unreadCount, refreshUnread, decrementUnread, clearUnread],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications harus di dalam NotificationProvider");
  return ctx;
}
