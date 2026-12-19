import { ArrowUpRight, AtSign, Globe, LocateFixed, MapPin } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { catalogApi } from "../api/catalog";
import { ApiError } from "../api/client";
import type { BrandDetail } from "../api/types";
import { FollowBrandButton } from "../components/FollowBrandButton";
import { PromoCard, PromoCardSkeleton } from "../components/PromoCard";
import { clock } from "../lib/format";
import { currentPosition, distanceKm, formatKm } from "../lib/geo";
import { useAsync } from "../lib/use-async";
import { usePagedList } from "../lib/use-paged-list";
import { NotFoundPage } from "./NotFoundPage";
import "./brand.css";

type Tab = "active" | "history";

export function BrandPage() {
  const slug = useParams().slug ?? "";
  const { data: brand, error, loading, reload } = useAsync(() => catalogApi.brand(slug), [slug]);

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;

  return (
    <div className="container page">
      {loading && !brand && <div className="skeleton brand-skeleton" aria-label="Memuat brand" />}
      {error && !brand && (
        <div className="glass panel empty" role="alert">
          <p className="error-text">{error.message}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Coba lagi
          </button>
        </div>
      )}
      {brand && <BrandContent brand={brand} />}
    </div>
  );
}

function BrandContent({ brand }: { brand: BrandDetail }) {
  const [tab, setTab] = useState<Tab>(brand.activePromoCount === 0 && brand.historyPromoCount > 0 ? "history" : "active");
  const list = usePagedList((page) => catalogApi.brandPromos(brand.slug, { status: tab, page, limit: 8 }), `${brand.slug}:${tab}`);

  return (
    <>
      <header className="brand-hero glass">
        <div className="brand-avatar" aria-hidden="true">
          {brand.logoUrl ? <img src={brand.logoUrl} alt="" /> : brand.name.charAt(0)}
        </div>
        <div className="brand-info">
          <Link to={`/?category=${brand.category.slug}`} className="badge badge-neutral brand-cat">
            {brand.category.name}
          </Link>
          <h1>{brand.name}</h1>
          {brand.description && <p className="brand-desc">{brand.description}</p>}
          {brand.tags.length > 0 && (
            <ul className="tag-list" aria-label="Tag">
              {brand.tags.map((t) => (
                <li key={t}>#{t}</li>
              ))}
            </ul>
          )}
          <div className="row brand-actions">
            <FollowBrandButton brandId={brand.id} brandName={brand.name} />
            {brand.links.map((l) => (
              <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                {l.type === "INSTAGRAM" ? <AtSign size={16} aria-hidden="true" /> : <Globe size={16} aria-hidden="true" />}
                {l.type === "INSTAGRAM" ? "Instagram" : "Website"}
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            ))}
          </div>
          <p className="muted brand-follow-hint">Dengan lonceng aktif, promo baru dari {brand.name} langsung masuk notifikasi.</p>
        </div>
        <dl className="brand-stats">
          <div>
            <dt>Promo aktif</dt>
            <dd>{brand.activePromoCount}</dd>
          </div>
          <div>
            <dt>Riwayat</dt>
            <dd>{brand.historyPromoCount}</dd>
          </div>
          <div>
            <dt>Cabang</dt>
            <dd>{brand.branches.length}</dd>
          </div>
        </dl>
      </header>

      <div className="brand-grid">
        <section className="stack" aria-labelledby="promo-tabs-title">
          <h2 id="promo-tabs-title" className="sr-only">
            Promo {brand.name}
          </h2>
          <div className="tabs glass" role="tablist" aria-label="Promo brand">
            {(
              [
                ["active", "Promo aktif", brand.activePromoCount],
                ["history", "Riwayat promo", brand.historyPromoCount],
              ] as const
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                role="tab"
                id={`tab-${value}`}
                aria-selected={tab === value}
                aria-controls="brand-promos"
                className="tab"
                onClick={() => setTab(value)}
              >
                {label} <span className="tab-count">{count}</span>
              </button>
            ))}
          </div>

          <div id="brand-promos" role="tabpanel" aria-labelledby={`tab-${tab}`} aria-busy={list.loading} className="stack">
            {list.error && (
              <div className="glass panel empty" role="alert">
                <p className="error-text">{list.error}</p>
                <button type="button" className="btn btn-ghost" onClick={list.retry}>
                  Coba lagi
                </button>
              </div>
            )}
            {!list.loading && !list.error && list.items.length === 0 && (
              <div className="glass panel empty">
                <p className="muted">{tab === "active" ? "Belum ada promo aktif dari brand ini." : "Belum ada riwayat promo."}</p>
              </div>
            )}
            <div className="promo-grid brand-promo-grid">
              {list.items.map((p) => (
                <PromoCard key={p.id} promo={p} />
              ))}
              {list.loading && Array.from({ length: 2 }, (_, i) => <PromoCardSkeleton key={i} />)}
            </div>
            {list.hasMore && (
              <button type="button" className="btn btn-ghost load-more" onClick={list.loadMore}>
                Muat lebih banyak
              </button>
            )}
          </div>
        </section>

        <Branches branches={brand.branches} />
      </div>
    </>
  );
}

function Branches({ branches }: { branches: BrandDetail["branches"] }) {
  const [origin, setOrigin] = useState<{ lat: number; lng: number }>();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string>();

  const sorted = useMemo(() => {
    const withDistance = branches.map((b) => ({
      ...b,
      distance: origin && b.latitude != null && b.longitude != null ? distanceKm(origin, { lat: b.latitude, lng: b.longitude }) : undefined,
    }));
    return origin ? withDistance.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)) : withDistance;
  }, [branches, origin]);

  async function locate() {
    setLocating(true);
    setGeoError(undefined);
    try {
      setOrigin(await currentPosition());
    } catch (e) {
      setGeoError((e as Error).message);
    } finally {
      setLocating(false);
    }
  }

  return (
    <aside className="glass panel stack brand-branches" aria-labelledby="branches-title">
      <div className="section-head">
        <h2 id="branches-title">{origin ? "Cabang terdekat" : "Cabang"}</h2>
      </div>
      {branches.length > 1 && (
        <button type="button" className="btn btn-ghost" onClick={locate} disabled={locating}>
          <LocateFixed size={16} aria-hidden="true" />
          {locating ? "Mencari lokasi…" : origin ? "Perbarui lokasi" : "Urutkan dari lokasi saya"}
        </button>
      )}
      {geoError && <p className="muted" role="status">{geoError}</p>}
      {sorted.length === 0 ? (
        <p className="muted">Belum ada data cabang.</p>
      ) : (
        <ul className="branch-list">
          {sorted.map((b) => (
            <li key={b.id}>
              <MapPin size={18} aria-hidden="true" />
              <div>
                <strong>{b.name}</strong>
                {b.distance != null && <span className="badge badge-neutral branch-distance">{formatKm(b.distance)}</span>}
                <p className="muted">
                  {b.address}, {b.city}
                </p>
                {b.openTime && b.closeTime && (
                  <p className="muted">
                    Buka {clock(b.openTime)} – {clock(b.closeTime)}
                  </p>
                )}
                {b.latitude != null && b.longitude != null && (
                  <a
                    className="map-link"
                    href={`https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Buka di peta
                    <ArrowUpRight size={14} aria-hidden="true" />
                    <span className="sr-only">(tab baru)</span>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
