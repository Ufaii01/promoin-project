import { Check, Columns3 } from "lucide-react";
import { useCompare } from "../compare/CompareContext";
import { useToast } from "./Toast";

export function CompareButton({
  promoId,
  title,
  brandName,
  size = "compact",
}: {
  promoId: number;
  title: string;
  brandName: string;
  size?: "compact" | "full";
}) {
  const { has, toggle } = useCompare();
  const toast = useToast();
  const active = has(promoId);

  function handleClick() {
    const res = toggle({ id: promoId, title, brandName });
    if (res.error) {
      toast(res.error, "error");
      return;
    }
    toast(res.added ? "Ditambahkan ke daftar bandingkan" : "Dihapus dari daftar bandingkan");
  }

  return (
    <button
      type="button"
      className={size === "full" ? `btn ${active ? "btn-primary" : "btn-ghost"}` : `compare-chip${active ? " active" : ""}`}
      aria-pressed={active}
      aria-label={active ? `Hapus ${title} dari bandingkan` : `Bandingkan ${title}`}
      onClick={handleClick}
    >
      {active ? <Check size={15} aria-hidden="true" /> : <Columns3 size={15} aria-hidden="true" />}
      <span>{active ? "Dibandingkan" : "Bandingkan"}</span>
    </button>
  );
}
