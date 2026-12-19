import { Columns3, Trash2, X } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useCompare } from "../compare/CompareContext";
import "./compare-bar.css";

export function CompareBar() {
  const { items, remove, clear } = useCompare();
  const { pathname } = useLocation();

  if (items.length === 0 || pathname === "/bandingkan" || pathname.startsWith("/admin")) {
    return null;
  }

  const ready = items.length >= 2;

  return (
    <aside className="compare-bar-wrap" aria-label="Daftar bandingkan promo">
      <div className="container">
        <div className="compare-bar glass">
          <div className="compare-bar-items">
            <span className="compare-bar-count">
              <Columns3 size={16} aria-hidden="true" />
              {items.length}/4 dipilih
            </span>
            <div className="compare-bar-chips">
              {items.map((item) => (
                <span key={item.id} className="compare-bar-chip">
                  <span className="compare-bar-chip-text">{item.title}</span>
                  <button
                    type="button"
                    className="compare-bar-chip-rm"
                    aria-label={`Hapus ${item.title} dari bandingkan`}
                    onClick={() => remove(item.id)}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="compare-bar-actions">
            <button type="button" className="btn btn-ghost compare-bar-clear" onClick={clear} aria-label="Kosongkan daftar bandingkan">
              <Trash2 size={16} aria-hidden="true" />
              <span className="compare-clear-label">Hapus</span>
            </button>
            {ready ? (
              <Link to="/bandingkan" className="btn btn-primary">
                Bandingkan ({items.length})
              </Link>
            ) : (
              <span className="compare-bar-hint muted">Pilih 1 promo lagi</span>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
