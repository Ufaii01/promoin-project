import { useEffect, useRef, useState } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

interface GoogleIdApi {
  accounts: {
    id: {
      initialize: (opts: { client_id: string; callback: (r: { credential: string }) => void }) => void;
      renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdApi;
  }
}

let scriptPromise: Promise<void> | undefined;
function loadScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Gagal memuat tombol Google"));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export const isGoogleEnabled = Boolean(CLIENT_ID);

/** Tombol resmi "Masuk dengan Google" (Google Identity Services), sesuai pedoman branding Google. */
export function GoogleButton({ onCredential, text = "signin_with" }: { onCredential: (idToken: string) => void; text?: "signin_with" | "signup_with" }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!CLIENT_ID) return;
    let active = true;
    loadScript()
      .then(() => {
        if (!active || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: (r) => callback.current(r.credential) });
        window.google.accounts.id.renderButton(ref.current, { theme: "outline", size: "large", shape: "pill", text, width: 320, locale: "id" });
      })
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [text]);

  if (!CLIENT_ID) return null;
  return (
    <div className="google-btn">
      <div ref={ref} />
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
