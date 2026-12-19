import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import "./toast.css";

type Show = (message: string, tone?: "ok" | "error") => void;
const ToastContext = createContext<Show>(() => undefined);

/** Pesan singkat di bawah layar, dibacakan pembaca layar lewat aria-live. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: "ok" | "error" }>();

  const show = useCallback<Show>((message, tone = "ok") => {
    const id = Date.now();
    setToast({ id, message, tone });
    setTimeout(() => setToast((t) => (t?.id === id ? undefined : t)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" aria-live="polite" role="status">
        {toast && (
          <div key={toast.id} className={`toast glass glass-strong toast-${toast.tone}`}>
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
