import { Bell, BellRing } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useSaved } from "../saved/SavedContext";
import { useToast } from "./Toast";

/** Tombol lonceng oranye: simpan promo ke kalender dan ingatkan sebelum berakhir. */
export function SaveButton({ promoId, title, size = "icon" }: { promoId: number; title: string; size?: "icon" | "full" }) {
  const { user } = useAuth();
  const { isSaved, toggle } = useSaved();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const saved = isSaved(promoId);

  async function onClick() {
    if (!user) {
      navigate(`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setBusy(true);
    try {
      await toggle(promoId);
      toast(saved ? "Dihapus dari kalender" : "Disimpan ke kalender. Kamu akan diingatkan sebelum promo berakhir");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const Icon = saved ? BellRing : Bell;
  const label = saved ? "Tersimpan" : "Simpan & ingatkan";

  return (
    <button
      type="button"
      className={`btn btn-bell save-btn ${size === "icon" ? "btn-icon" : ""}`}
      aria-pressed={saved}
      aria-label={size === "icon" ? `${label}: ${title}` : undefined}
      title={size === "icon" ? label : undefined}
      disabled={busy}
      onClick={onClick}
    >
      <Icon size={size === "icon" ? 18 : 18} aria-hidden="true" />
      {size === "full" && <span>{label}</span>}
    </button>
  );
}
