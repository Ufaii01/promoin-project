import { Flag, X } from "lucide-react";
import { useState } from "react";
import { catalogApi } from "../api/catalog";
import { ApiError } from "../api/client";
import type { ReportReason } from "../api/types";
import { useToast } from "./Toast";
import "./report-modal.css";

const REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: "NOT_MATCHING", label: "Tidak sesuai postingan asli" },
  { value: "EXPIRED", label: "Sudah tidak berlaku" },
  { value: "CANNOT_USE", label: "Tidak dapat digunakan di toko" },
  { value: "WRONG_INFO", label: "Harga, tanggal, atau syarat salah" },
  { value: "OTHER", label: "Lainnya" },
];

export function ReportModal({
  promoId,
  promoTitle,
  onClose,
}: {
  promoId: number;
  promoTitle: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState<ReportReason>("WRONG_INFO");
  const [detail, setDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await catalogApi.report(promoId, { reason, detail: detail.trim() || undefined });
      setDone(true);
      toast("Laporan dikirim");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Gagal mengirim laporan", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div className="modal-card glass stack">
        <div className="modal-head">
          <div className="row">
            <Flag size={18} aria-hidden="true" />
            <h2 id="report-modal-title">Laporkan promo</h2>
          </div>
          <button type="button" className="btn btn-ghost modal-close" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="muted" style={{ fontSize: 13 }}>{promoTitle}</p>

        {done ? (
          <div className="stack">
            <p>
              Terima kasih! Laporanmu sudah kami terima. Hasil pengecekan admin akan dikirimkan lewat{" "}
              <strong>email</strong> dan <strong>notifikasi</strong>.
            </p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Tutup
            </button>
          </div>
        ) : (
          <form className="stack" onSubmit={submit}>
            <fieldset className="report-reasons">
              <legend className="field-label">Pilih alasan laporan</legend>
              {REASONS.map((r) => (
                <label key={r.value} className={`report-reason${reason === r.value ? " active" : ""}`}>
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </fieldset>

            <label className="field">
              <span>Detail tambahan (opsional)</span>
              <textarea
                className="input"
                rows={3}
                placeholder="Contoh: Di poster tertulis diskon 20%, bukan 30%."
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
              />
            </label>

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? "Mengirim..." : "Kirim laporan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
