import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { authApi } from "../api/auth";
import { ApiError } from "../api/client";
import type { Session } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { GoogleButton, isGoogleEnabled } from "../auth/GoogleButton";
import "./auth.css";

type Mode = "masuk" | "daftar";
type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

/** Hanya izinkan redirect ke path internal, cegah open redirect. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function AuthPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get("tab") === "daftar" ? "daftar" : "masuk";
  const next = safeNext(params.get("next"));

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  if (user) return <Navigate to={next} replace />;

  function switchMode(m: Mode) {
    const p = new URLSearchParams(params);
    if (m === "daftar") p.set("tab", "daftar");
    else p.delete("tab");
    setParams(p, { replace: true });
    setError(undefined);
    setFieldErrors({});
  }

  async function run(action: () => Promise<Session>) {
    setSubmitting(true);
    setError(undefined);
    setFieldErrors({});
    try {
      signIn(await action());
      navigate(next, { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 400 && Array.isArray(e.details)) {
        const errs: FieldErrors = {};
        for (const d of e.details as Array<{ path: string; message: string }>) errs[d.path as keyof FieldErrors] ??= d.message;
        setFieldErrors(errs);
      } else {
        setError((e as Error).message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "");
    const password = String(f.get("password") ?? "");
    if (mode === "daftar") void run(() => authApi.register({ name: String(f.get("name") ?? ""), email, password }));
    else void run(() => authApi.login({ email, password }));
  }

  return (
    <div className="container page auth-page">
      <section className="auth-card glass" aria-labelledby="auth-title">
        <div className="auth-head">
          <h1 id="auth-title">{mode === "masuk" ? "Masuk ke Promoin" : "Buat akun Promoin"}</h1>
          <p className="muted">Simpan promo ke kalender, ikuti brand favorit, dan dapat pengingat sebelum promo berakhir.</p>
        </div>

        <div className="tabs auth-tabs" role="tablist" aria-label="Masuk atau daftar">
          {(["masuk", "daftar"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} className="tab" onClick={() => switchMode(m)}>
              {m === "masuk" ? "Masuk" : "Daftar"}
            </button>
          ))}
        </div>

        {isGoogleEnabled && (
          <>
            <GoogleButton text={mode === "daftar" ? "signup_with" : "signin_with"} onCredential={(token) => void run(() => authApi.google(token))} />
            <p className="divider">
              <span>atau dengan email</span>
            </p>
          </>
        )}

        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}

        <form className="auth-form" onSubmit={onSubmit} noValidate>
          {mode === "daftar" && (
            <Field label="Nama" error={fieldErrors.name}>
              {(props) => <input {...props} name="name" autoComplete="name" required minLength={2} maxLength={80} />}
            </Field>
          )}
          <Field label="Email" error={fieldErrors.email}>
            {(props) => <input {...props} name="email" type="email" autoComplete="email" required inputMode="email" />}
          </Field>
          <Field label="Kata sandi" error={fieldErrors.password} hint={mode === "daftar" ? "Minimal 8 karakter" : undefined}>
            {(props) => (
              <div className="password-wrap">
                <input
                  {...props}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "daftar" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "daftar" ? 8 : 1}
                />
                <button
                  type="button"
                  className="btn btn-icon password-toggle"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
            )}
          </Field>
          <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>
            {submitting ? "Memproses…" : mode === "masuk" ? "Masuk" : "Daftar"}
          </button>
        </form>

        <p className="muted auth-switch">
          {mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
          <button type="button" className="link-btn" onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")}>
            {mode === "masuk" ? "Daftar" : "Masuk"}
          </button>
        </p>
      </section>
    </div>
  );
}

let fieldSeq = 0;

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; className: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const [id] = useState(() => `f${++fieldSeq}`);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, className: "input", "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {error ? (
        <span id={`${id}-err`} className="error-text">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="muted field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}
