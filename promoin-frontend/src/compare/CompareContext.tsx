import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface CompareEntry {
  id: number;
  title: string;
  brandName: string;
}

interface CompareValue {
  items: CompareEntry[];
  has: (id: number) => boolean;
  toggle: (entry: CompareEntry) => { added: boolean; error?: string };
  remove: (id: number) => void;
  clear: () => void;
}

const KEY = "promoin.compare";
const MAX_COMPARE = 4;

const CompareContext = createContext<CompareValue | null>(null);

function loadStored(): CompareEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is CompareEntry => x && typeof x.id === "number" && typeof x.title === "string")
      .slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

function saveStored(items: CompareEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Abaikan jika storage penuh.
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CompareEntry[]>(loadStored);

  const update = useCallback((next: CompareEntry[] | ((prev: CompareEntry[]) => CompareEntry[])) => {
    setItems((prev) => {
      const resolved = typeof next === "function" ? next(prev) : next;
      saveStored(resolved);
      return resolved;
    });
  }, []);

  const has = useCallback((id: number) => items.some((x) => x.id === id), [items]);

  const toggle = useCallback(
    (entry: CompareEntry): { added: boolean; error?: string } => {
      if (items.some((x) => x.id === entry.id)) {
        update((prev) => prev.filter((x) => x.id !== entry.id));
        return { added: false };
      }
      if (items.length >= MAX_COMPARE) {
        return { added: false, error: `Maksimal ${MAX_COMPARE} promo dapat dibandingkan` };
      }
      update((prev) => [...prev, entry]);
      return { added: true };
    },
    [items, update],
  );

  const remove = useCallback(
    (id: number) => {
      update((prev) => prev.filter((x) => x.id !== id));
    },
    [update],
  );

  const clear = useCallback(() => {
    update([]);
  }, [update]);

  const value = useMemo<CompareValue>(() => ({ items, has, toggle, remove, clear }), [items, has, toggle, remove, clear]);

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare harus di dalam CompareProvider");
  return ctx;
}
