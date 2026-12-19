import { BadgePercent, Gift, RotateCcw, Search, Sparkles, Tag, Wallet } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { catalogApi } from "../api/catalog";
import type { PaymentMethod, PromoCard as Promo, PromoSort, PromoType } from "../api/types";
import { PromoCard, PromoCardSkeleton } from "../components/PromoCard";
import { wibDateKey } from "../lib/format";
import { useAsync } from "../lib/use-async";
import "./home.css";

const PAGE_SIZE = 12;

const TYPE_TILES: Array<{ type: PromoType; label: string; hint: string; icon: typeof Tag }> = [
  { type: "PERCENT_DISCOUNT", label: "Diskon", hint: "Potongan persen", icon: BadgePercent },
  { type: "BUY_X_GET_Y", label: "Beli X Gratis Y", hint: "Bawa teman, lebih hemat", icon: Gift },
  { type: "CASHBACK", label: "Cashback", hint: "Saldo kembali", icon: Wallet },
  { type: "SPECIAL_PRICE", label: "Harga spesial", hint: "Paket & AYCE", icon: Tag },
];

const SORT_LABEL: Record<PromoSort, string> = {
  newest: "Terbaru",
  ending: "Segera berakhir",
  discount: "Diskon terbesar",
};

const PAYMENT_GROUP: Record<PaymentMethod["type"], string> = {
  EWALLET: "E-wallet",
  DEBIT_CARD: "Kartu debit",
  CREDIT_CARD: "Kartu kredit",
  CASH: "Tunai",
  OTHER: "Lainnya",
};

const FILTER_KEYS = ["q", "category", "type", "paymentMethod", "validOn"] as const;

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const filters = {
    q: params.get("q") ?? "",
    category: params.get("category") ?? "",
    type: params.get("type") ?? "",
    paymentMethod: params.get("paymentMethod") ?? "",
    validOn: params.get("validOn") ?? "",
    sort: (params.get("sort") as PromoSort | null) ?? "newest",
  };
  const hasFilter = FILTER_KEYS.some((k) => filters[k]);
  const filterKey = JSON.stringify(filters);

  const categories = useAsync(() => catalogApi.categories(), []);
  const payments = useAsync(() => catalogApi.paymentMethods(), []);
  const endingSoon = useAsync(() => catalogApi.promos({ sort: "ending", limit: 4 }), []);

  // Daftar utama dengan tombol "Muat lebih banyak"
  const [items, setItems] = useState<Promo[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(undefined);
    catalogApi
      .promos({ ...filters, page, limit: PAGE_SIZE })
      .then((res) => {
        if (!active) return;
        setItems((prev) => (page === 1 ? res.data : [...prev, ...res.data]));
        setTotal(res.meta.total);
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, page, retry]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setPage(1);
    setParams(next, { replace: true });
  }

  function toggle(key: "category" | "type", value: string) {
    update(key, filters[key] === value ? "" : value);
  }

  function reset() {
    setPage(1);
    setParams(filters.sort === "newest" ? {} : { sort: filters.sort }, { replace: true });
  }

  function onSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("q");
    update("q", String(value ?? "").trim());
  }

  const today = wibDateKey(new Date());
  const validMode = !filters.validOn ? "" : filters.validOn === "today" ? "today" : "date";

  return (
    <div className="container page">
      <section className="glass hero home-hero" aria-labelledby="hero-title">
        <p className="badge badge-neutral">Promo dari banyak brand, satu tempat</p>
        <h1 id="hero-title">Temukan promo yang bisa kamu pakai hari ini</h1>
        <form className="search" role="search" onSubmit={onSearch}>
          <Search size={20} aria-hidden="true" className="search-icon" />
          <label htmlFor="q" className="sr-only">
            Cari promo atau brand
          </label>
          <input id="q" name="q" key={filters.q} defaultValue={filters.q} className="search-input" placeholder="Cari promo atau brand" />
          <button type="submit" className="btn btn-primary">
            Cari
          </button>
        </form>
        <p className="ai-hint muted">
          <Sparkles size={16} aria-hidden="true" /> Tanya AI dengan kalimat biasa segera hadir.
        </p>

        {/* Dekorasi: tumpukan tiket promo kaca */}
        <div className="hero-art" aria-hidden="true">
          <span className="ticket ticket-1 type-PERCENT_DISCOUNT">
            <small>Diskon</small>
            <b>30%</b>
          </span>
          <span className="ticket ticket-2 type-BUY_X_GET_Y">
            <small>Beli 1</small>
            <b>Gratis 1</b>
          </span>
          <span className="ticket ticket-3 type-CASHBACK">
            <small>Cashback</small>
            <b>20%</b>
          </span>
          <span className="ticket ticket-4 type-SPECIAL_PRICE">
            <small>AYCE</small>
            <b>Rp119 rb</b>
          </span>
        </div>
      </section>

      <section aria-label="Jenis promo" className="type-tiles">
        {TYPE_TILES.map(({ type, label, hint, icon: Icon }) => (
          <button
            key={type}
            type="button"
            className={`type-tile glass accent-${type}`}
            aria-pressed={filters.type === type}
            onClick={() => toggle("type", type)}
          >
            <span className={`type-tile-icon type-${type}`}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="type-tile-text">
              <strong>{label}</strong>
              <span className="muted">{hint}</span>
            </span>
          </button>
        ))}
      </section>

      <section className="filters" aria-label="Filter promo">
        <div className="chips" role="group" aria-label="Kategori">
          <button type="button" className="chip" aria-pressed={!filters.category} onClick={() => update("category", "")}>
            Semua
          </button>
          {categories.data?.map((c) => (
            <button key={c.slug} type="button" className="chip" aria-pressed={filters.category === c.slug} onClick={() => toggle("category", c.slug)}>
              {c.name}
            </button>
          ))}
        </div>

        <div className="filter-bar glass">
          <label className="field">
            <span>Metode bayar</span>
            <select className="select" value={filters.paymentMethod} onChange={(e) => update("paymentMethod", e.target.value)}>
              <option value="">Semua metode</option>
              {groupPayments(payments.data ?? []).map(([group, list]) => (
                <optgroup key={group} label={group}>
                  {list.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Berlaku</span>
            <select
              className="select"
              value={validMode}
              onChange={(e) => update("validOn", e.target.value === "date" ? today : e.target.value)}
            >
              <option value="">Kapan saja</option>
              <option value="today">Hari ini</option>
              <option value="date">Pilih tanggal</option>
            </select>
          </label>

          {validMode === "date" && (
            <label className="field">
              <span>Tanggal</span>
              <input type="date" className="input" min={today} value={filters.validOn} onChange={(e) => update("validOn", e.target.value)} />
            </label>
          )}

          <label className="field">
            <span>Urutkan</span>
            <select className="select" value={filters.sort} onChange={(e) => update("sort", e.target.value === "newest" ? "" : e.target.value)}>
              {Object.entries(SORT_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          {hasFilter && (
            <button type="button" className="btn btn-ghost filter-reset" onClick={reset}>
              <RotateCcw size={16} aria-hidden="true" />
              Reset filter
            </button>
          )}
        </div>
      </section>

      {!hasFilter && (endingSoon.data?.data.length ?? 0) > 0 && (
        <section className="stack" aria-labelledby="ending-title">
          <h2 id="ending-title" className="section-title">
            Segera berakhir
          </h2>
          <div className="promo-grid">
            {endingSoon.data!.data.map((p) => (
              <PromoCard key={p.id} promo={p} />
            ))}
          </div>
        </section>
      )}

      <section className="stack" aria-labelledby="list-title" aria-busy={loading}>
        <div className="section-head">
          <h2 id="list-title" className="section-title">
            {hasFilter ? "Hasil pencarian" : "Semua promo"}
          </h2>
          {!loading && !error && <p className="muted" aria-live="polite">{total} promo</p>}
        </div>

        {error && (
          <div className="glass panel empty" role="alert">
            <p className="error-text">{error}</p>
            <button type="button" className="btn btn-ghost" onClick={() => setRetry((r) => r + 1)}>
              Coba lagi
            </button>
          </div>
        )}

        {!error && !loading && items.length === 0 && (
          <div className="glass panel empty">
            <h3>Belum ada promo yang cocok</h3>
            <p className="muted">Coba ganti kategori, metode bayar, atau tanggal berlaku.</p>
            {hasFilter && (
              <button type="button" className="btn btn-primary" onClick={reset}>
                Reset filter
              </button>
            )}
          </div>
        )}

        <div className="promo-grid">
          {items.map((p) => (
            <PromoCard key={p.id} promo={p} />
          ))}
          {loading && Array.from({ length: page === 1 ? 4 : 2 }, (_, i) => <PromoCardSkeleton key={i} />)}
        </div>

        {!loading && items.length < total && (
          <button type="button" className="btn btn-ghost load-more" onClick={() => setPage((p) => p + 1)}>
            Muat lebih banyak
          </button>
        )}
      </section>
    </div>
  );
}

function groupPayments(list: PaymentMethod[]): Array<[string, PaymentMethod[]]> {
  const groups = new Map<string, PaymentMethod[]>();
  for (const m of list) {
    const key = PAYMENT_GROUP[m.type];
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  return [...groups];
}
