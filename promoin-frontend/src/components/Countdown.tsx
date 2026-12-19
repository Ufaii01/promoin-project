import { useEffect, useState } from "react";
import "./countdown.css";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { hari: Math.floor(s / 86400), jam: Math.floor((s % 86400) / 3600), menit: Math.floor((s % 3600) / 60), detik: s % 60 };
}

/** Hitung mundur ke `target`. */
export function Countdown({ target, label }: { target: string; label: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const p = parts(new Date(target).getTime() - now);
  const summary = `${label} ${p.hari} hari ${p.jam} jam ${p.menit} menit`;

  return (
    <div className="countdown" role="timer" aria-label={summary}>
      <span className="countdown-label">{label}</span>
      <div className="countdown-boxes" aria-hidden="true">
        {Object.entries(p).map(([unit, value]) => (
          <span key={unit} className="countdown-box">
            <b>{String(value).padStart(2, "0")}</b>
            <small>{unit}</small>
          </span>
        ))}
      </div>
    </div>
  );
}
