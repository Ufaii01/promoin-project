import { Award, Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { catalogApi } from "../api/catalog";
import { ApiError } from "../api/client";
import type { CompareItem, CompareResult } from "../api/types";
import { useCompare } from "../compare/CompareContext";
import { CHANNEL_LABEL, PROMO_TYPE_LABEL, promoValue, rupiah } from "../lib/format";
import "./compare.css";

export function ComparePage() {
  const { items: selected, remove, clear } = useCompare();
  const [people, setPeople] = useState(2);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ids = selected.map((x) => x.id);
  const idsKey = ids.join(",");

  useEffect(() => {
    if (ids.length < 2) {
      setResult(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    catalogApi
      .compare(ids, people)
      .then((res) => {
        if (!cancelled) setResult(res);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Gagal membandingkan promo");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [idsKey, people]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="container page stack">
      <div className="compare-head">
        <div>
          <h1>Bandingkan promo</h1>
          <p className="muted">Hitung total harga, harga per orang, dan hemat untuk rombonganmu.</p>
        </div>

        {selected.length >= 2 && (
          <div className="compare-controls">
            <div className="stepper glass" role="group" aria-label="Jumlah orang">
              <button
                type="button"
                className="btn btn-ghost stepper-btn"
                onClick={() => setPeople((n) => Math.max(1, n - 1))}
                disabled={people <= 1}
                aria-label="Kurangi jumlah orang"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span className="stepper-val">{people} orang</span>
              <button
                type="button"
                className="btn btn-ghost stepper-btn"
                onClick={() => setPeople((n) => Math.min(50, n + 1))}
                disabled={people >= 50}
                aria-label="Tambah jumlah orang"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="btn btn-ghost" onClick={clear}>
              <Trash2 size={16} aria-hidden="true" />
              Kosongkan
            </button>
          </div>
        )}
      </div>

      {selected.length < 2 ? (
        <section className="glass panel empty stack">
          <h2>Pilih minimal 2 promo</h2>
          <p className="muted">
            {selected.length === 1
              ? `Baru ada 1 promo (${selected[0].title}). Tambahkan 1–3 promo lagi untuk membandingkan.`
              : "Centang tombol Bandingkan di kartu promo dari Beranda atau halaman Brand (maksimal 4 promo)."}
          </p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link to="/" className="btn btn-primary">
              Cari promo di beranda
            </Link>
          </div>
        </section>
      ) : error ? (
        <section className="glass panel empty stack" role="alert">
          <p className="error-text">{error}</p>
          <p className="muted">Salah satu promo mungkin sudah berakhir atau dihapus.</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <button type="button" className="btn btn-ghost" onClick={clear}>
              Kosongkan daftar
            </button>
            <Link to="/" className="btn btn-primary">
              Kembali ke beranda
            </Link>
          </div>
        </section>
      ) : loading && !result ? (
        <div className="skeleton" style={{ height: 320, borderRadius: 24 }} aria-label="Memuat perbandingan" />
      ) : result ? (
        <>
          {/* Tampilan tabel untuk desktop */}
          <div className="compare-table-wrap glass">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Keterangan</th>
                  {result.items.map((item) => (
                    <th key={item.promo.id} scope="col" className={item.isCheapest ? "cheapest-col" : undefined}>
                      <div className="compare-col-head">
                        <div className="compare-col-badges">
                          <span className={`badge type-${item.promo.type}`}>{PROMO_TYPE_LABEL[item.promo.type]}</span>
                          {item.isCheapest && (
                            <span className="badge cheapest-badge">
                              <Award size={14} aria-hidden="true" />
                              Paling hemat
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost compare-rm-btn"
                          onClick={() => remove(item.promo.id)}
                          aria-label={`Hapus ${item.promo.title}`}
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="compare-col-brand muted">{item.promo.brand.name}</p>
                      <Link to={`/promo/${item.promo.id}`} className="compare-col-title">
                        {item.promo.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Penawaran</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      <strong>{promoValue(item.promo)}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Harga normal ({result.people} orang)</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.calculation.normalTotal != null ? rupiah(item.calculation.normalTotal) : <span className="muted">—</span>}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Total bayar</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.calculation.applicable && item.calculation.finalTotal != null ? (
                        <strong className="compare-price">{rupiah(item.calculation.finalTotal)}</strong>
                      ) : (
                        <span className="compare-unavail">{item.calculation.reason ?? "Tidak dapat dihitung"}</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Harga per orang</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.calculation.applicable && item.calculation.pricePerPerson != null ? (
                        <strong>{rupiah(item.calculation.pricePerPerson)}</strong>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Hemat</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.calculation.applicable && item.calculation.savingsTotal != null ? (
                        <span>
                          {rupiah(item.calculation.savingsTotal)}
                          {item.calculation.savingsPercent != null ? ` (${item.calculation.savingsPercent}%)` : ""}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Layanan</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {CHANNEL_LABEL[item.promo.channel]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Metode bayar</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.promo.paymentMethods.length
                        ? item.promo.paymentMethods.map((m) => m.name).join(", ")
                        : "Semua metode"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Syarat</th>
                  {result.items.map((item) => (
                    <td key={item.promo.id} className={item.isCheapest ? "cheapest-col" : undefined}>
                      {item.promo.terms.length ? (
                        <ul className="compare-terms">
                          {item.promo.terms.slice(0, 3).map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="muted">Tidak ada syarat khusus</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Tampilan kartu untuk HP */}
          <div className="compare-mobile-list">
            {result.items.map((item) => (
              <CompareMobileCard key={item.promo.id} item={item} people={result.people} onRemove={() => remove(item.promo.id)} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function CompareMobileCard({ item, people, onRemove }: { item: CompareItem; people: number; onRemove: () => void }) {
  const { promo, calculation, isCheapest } = item;
  return (
    <article className={`compare-mobile-card glass accent-${promo.type}${isCheapest ? " cheapest-card" : ""}`}>
      <div className="compare-col-head">
        <div className="compare-col-badges">
          <span className={`badge type-${promo.type}`}>{PROMO_TYPE_LABEL[promo.type]}</span>
          {isCheapest && (
            <span className="badge cheapest-badge">
              <Award size={14} aria-hidden="true" />
              Paling hemat
            </span>
          )}
        </div>
        <button type="button" className="btn btn-ghost compare-rm-btn" onClick={onRemove} aria-label={`Hapus ${promo.title}`}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div>
        <p className="muted" style={{ fontSize: 13 }}>{promo.brand.name}</p>
        <Link to={`/promo/${promo.id}`} className="compare-col-title">
          {promo.title}
        </Link>
      </div>

      <dl className="compare-mobile-dl">
        <div>
          <dt className="muted">Total ({people} orang)</dt>
          <dd>
            {calculation.applicable && calculation.finalTotal != null ? (
              <strong className="compare-price">{rupiah(calculation.finalTotal)}</strong>
            ) : (
              <span className="compare-unavail">{calculation.reason ?? "Tidak dapat dihitung"}</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="muted">Per orang</dt>
          <dd>{calculation.applicable && calculation.pricePerPerson != null ? rupiah(calculation.pricePerPerson) : "—"}</dd>
        </div>
        <div>
          <dt className="muted">Normal</dt>
          <dd>{calculation.normalTotal != null ? rupiah(calculation.normalTotal) : "—"}</dd>
        </div>
        <div>
          <dt className="muted">Hemat</dt>
          <dd>
            {calculation.applicable && calculation.savingsTotal != null
              ? `${rupiah(calculation.savingsTotal)}${calculation.savingsPercent != null ? ` (${calculation.savingsPercent}%)` : ""}`
              : "—"}
          </dd>
        </div>
      </dl>
    </article>
  );
}
