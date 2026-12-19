import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { meApi } from "../api/me";
import { useAuth } from "../auth/AuthContext";

interface SavedState {
  isSaved: (promoId: number) => boolean;
  /** Simpan atau batal simpan. Tampilan langsung berubah, lalu dikembalikan jika request gagal. */
  toggle: (promoId: number) => Promise<void>;
  /** Bertambah setiap ada perubahan, supaya halaman (mis. Kalender) bisa memuat ulang. */
  version: number;
}

const SavedContext = createContext<SavedState | null>(null);

export function SavedProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) {
      setIds(new Set());
      return;
    }
    let active = true;
    meApi
      .savedIds()
      .then((list) => active && setIds(new Set(list)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user]);

  const toggle = useCallback(
    async (promoId: number) => {
      const wasSaved = ids.has(promoId);
      const flip = (saved: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (saved) next.add(promoId);
          else next.delete(promoId);
          return next;
        });
      flip(!wasSaved);
      try {
        await (wasSaved ? meApi.unsave(promoId) : meApi.save(promoId));
        setVersion((v) => v + 1);
      } catch (e) {
        flip(wasSaved);
        throw e;
      }
    },
    [ids],
  );

  const value = useMemo(() => ({ isSaved: (id: number) => ids.has(id), toggle, version }), [ids, toggle, version]);
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved(): SavedState {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved harus dipakai di dalam <SavedProvider>");
  return ctx;
}
