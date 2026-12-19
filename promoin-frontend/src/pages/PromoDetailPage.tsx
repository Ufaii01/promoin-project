import { ArrowUpRight, Check, ChevronLeft, CircleAlert, Clock, CreditCard, ExternalLink, Flag, MapPin, Minus, Plus, Store, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { catalogApi } from "../api/catalog";
import { ApiError } from "../api/client";
import type { PromoDetail, VoteSummary } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { CompareButton } from "../components/CompareButton";
import { Countdown } from "../components/Countdown";
import { PromoCard } from "../components/PromoCard";
import { ReportModal } from "../components/ReportModal";
import { SaveButton } from "../components/SaveButton";
import { useToast } from "../components/Toast";
import { calculatePromoPrice } from "../lib/pricing";
import {
  CHANNEL_LABEL,
  clock,
  formatDate,
  formatPeriod,
  PROMO_TYPE_LABEL,
  promoValue,
  rupiah,
  SOURCE_LABEL,
  WEEK_ORDER,
  WEEKDAY_LABEL,
} from "../lib/format";
import { useAsync } from "../lib/use-async";
import { NotFoundPage } from "./NotFoundPage";
import "./promo-detail.css";

export function PromoDetailPage() {
  const id = Number(useParams().id);
  const { data: promo, error, loading, reload } = useAsync(() => catalogApi.promo(id), [id]);

  if (!Number.isInteger(id) || id <= 0 || (error instanceof ApiError && (error.status === 404 || error.status === 400))) {
    return <NotFoundPage />;
  }

  return (
    <div className="container page">
      <Link to="/" className="back-link">
        <ChevronLeft size={18} aria-hidden="true" />
        Kembali ke beranda
      </Link>

      {loading && !promo && <div className="skeleton detail-skeleton" aria-label="Memuat promo" />}

      {error && !promo && (
        <div className="glass panel empty" role="alert">
          <p className="error-text">{error.message}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Coba lagi
          </button>
        </div>
      )}

      {promo && <Detail promo={promo} />}
    </div>
  );
}

function Detail({ promo }: { promo: PromoDetail }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [reportOpen, setReportOpen] = useState(false);
  const days = new Set(promo.validDays.length ? promo.validDays : WEEK_ORDER);
  const hasHours = promo.dailyStartTime && promo.dailyEndTime;

  function openReport() {
    if (!user) {
      navigate(`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setReportOpen(true);
  }

  return (
    <>
      {promo.isEnded && (
        <div className="notice glass" role="status">
          <CircleAlert size={18} aria-hidden="true" />
          Promo ini sudah berakhir pada {formatDate(promo.endsAt, { day: "numeric", month: "long", year: "numeric" })}.
        </div>
      )}

      <header className={`detail-hero glass accent-${promo.type}`}>
        <div className="detail-hero-main">
          <div className="row">
            <span className={`badge type-${promo.type}`}>{PROMO_TYPE_LABEL[promo.type]}</span>
            <span className="badge badge-neutral">{promo.category.name}</span>
          </div>
          <Link to={`/brand/${promo.brand.slug}`} className="detail-brand">
            <Store size={16} aria-hidden="true" />
            {promo.brand.name}
          </Link>
          <h1>{promo.title}</h1>
          <p className="detail-headline">{promo.headline}</p>
          <div className="row detail-actions">
            {!promo.isEnded && <SaveButton promoId={promo.id} title={promo.title} size="full" />}
            {!promo.isEnded && (
              <CompareButton promoId={promo.id} title={promo.title} brandName={promo.brand.name} size="full" />
            )}
            <Link to={`/brand/${promo.brand.slug}`} className="btn btn-primary">
              Cek brand
            </Link>
            {promo.sourceUrl && (
              <a href={promo.sourceUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                Lihat posting asli
                <ExternalLink size={16} aria-hidden="true" />
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            )}
            <button type="button" className="btn btn-ghost" onClick={openReport}>
              <Flag size={16} aria-hidden="true" />
              Laporkan promo ini
            </button>
          </div>
        </div>

        <div className="detail-hero-side">
          <p className="detail-value">{promoValue(promo)}</p>
          {!promo.isEnded && (
            <Countdown target={promo.hasStarted ? promo.endsAt : promo.startsAt} label={promo.hasStarted ? "Berakhir dalam" : "Mulai dalam"} />
          )}
        </div>
      </header>

      <div className="detail-grid">
        <div className="stack detail-main">
          <PriceInfo promo={promo} />

          {promo.description && (
            <section className="glass panel stack" aria-labelledby="desc-title">
              <h2 id="desc-title">Tentang promo</h2>
              <p>{promo.description}</p>
            </section>
          )}

          <section className="glass panel stack" aria-labelledby="terms-title">
            <h2 id="terms-title">Syarat & ketentuan</h2>
            {promo.terms.length ? (
              <ul className="check-list">
                {promo.terms.map((t) => (
                  <li key={t}>
                    <Check size={18} aria-hidden="true" className="icon-ok" />
                    {t}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Tidak ada syarat khusus yang dicantumkan.</p>
            )}

            {promo.exclusions.length > 0 && (
              <>
                <h3 className="sub-title">Tidak berlaku untuk</h3>
                <ul className="check-list">
                  {promo.exclusions.map((t) => (
                    <li key={t}>
                      <X size={18} aria-hidden="true" className="icon-no" />
                      {t}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>

        <aside className="stack detail-side" aria-label="Info berlaku">
          <section className="glass panel stack" aria-labelledby="when-title">
            <h2 id="when-title">Kapan berlaku</h2>
            <p>{formatPeriod(promo.startsAt, promo.endsAt)}</p>
            <ul className="day-pills" aria-label="Hari berlaku">
              {WEEK_ORDER.map((d) => (
                <li key={d} className={days.has(d) ? "on" : ""}>
                  <span aria-hidden="true">{WEEKDAY_LABEL[d]}</span>
                  <span className="sr-only">
                    {WEEKDAY_LABEL[d]}: {days.has(d) ? "berlaku" : "tidak berlaku"}
                  </span>
                </li>
              ))}
            </ul>
            <p className="info-line">
              <Clock size={16} aria-hidden="true" />
              {hasHours ? `${clock(promo.dailyStartTime!)} – ${clock(promo.dailyEndTime!)} WIB` : "Sepanjang jam buka"}
            </p>
            <p className="info-line">
              <Store size={16} aria-hidden="true" />
              {CHANNEL_LABEL[promo.channel]}
            </p>
          </section>

          <section className="glass panel stack" aria-labelledby="pay-title">
            <h2 id="pay-title">Metode bayar</h2>
            {promo.paymentMethods.length ? (
              <ul className="pay-list">
                {promo.paymentMethods.map((m) => (
                  <li key={m.slug} className="badge badge-neutral">
                    <CreditCard size={14} aria-hidden="true" />
                    {m.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Semua metode pembayaran.</p>
            )}
          </section>

          <section className="glass panel stack" aria-labelledby="branch-title">
            <h2 id="branch-title">{promo.allBranches ? "Berlaku di semua cabang" : "Cabang yang berlaku"}</h2>
            {promo.branches.length ? (
              <ul className="branch-list">
                {promo.branches.map((b) => (
                  <li key={b.id}>
                    <MapPin size={18} aria-hidden="true" />
                    <div>
                      <strong>{b.name}</strong>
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
            ) : (
              <p className="muted">Belum ada data cabang.</p>
            )}
          </section>

          <section className="glass panel stack source-box" aria-labelledby="source-title">
            <h2 id="source-title">Sumber</h2>
            <p className="info-line">{SOURCE_LABEL[promo.sourceType]}</p>
            {promo.sourcePostedAt && <p className="muted">Diposting {formatDate(promo.sourcePostedAt, { day: "numeric", month: "long", year: "numeric" })}</p>}
            <p className="muted">
              Terakhir dicek {formatDate(promo.checkedAt ?? promo.updatedAt, { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="source-note">Detail promo bisa berubah. Cek posting aslinya sebelum datang ke toko.</p>
          </section>

          <VoteBox promoId={promo.id} initial={promo.voteSummary} />
        </aside>
      </div>

      <MoreFromBrand promo={promo} />
      {reportOpen && <ReportModal promoId={promo.id} promoTitle={promo.title} onClose={() => setReportOpen(false)} />}
    </>
  );
}

/** Q5: "promo yang bisa digabung" diganti promo aktif lain dari brand yang sama. */
function MoreFromBrand({ promo }: { promo: PromoDetail }) {
  const { data } = useAsync(() => catalogApi.brandPromos(promo.brand.slug, { status: "active", limit: 5 }), [promo.brand.slug]);
  const others = (data?.data ?? []).filter((p) => p.id !== promo.id).slice(0, 4);
  if (others.length === 0) return null;
  const totalOthers = data!.meta.total - (data!.data.some((p) => p.id === promo.id) ? 1 : 0);

  return (
    <section className="stack more-from-brand" aria-labelledby="more-title">
      <div className="section-head">
        <h2 id="more-title" className="section-title">
          Promo lain dari {promo.brand.name}
        </h2>
        {totalOthers > others.length && (
          <Link to={`/brand/${promo.brand.slug}`} className="btn btn-ghost">
            Lihat semua
          </Link>
        )}
      </div>
      <div className="promo-grid">
        {others.map((p) => (
          <PromoCard key={p.id} promo={p} />
        ))}
      </div>
    </section>
  );
}

function PriceInfo({ promo }: { promo: PromoDetail }) {
  const [people, setPeople] = useState(() => promo.minPeople ?? 1);
  const calc = calculatePromoPrice(promo, people);

  const rows: Array<[string, string]> = [];
  if (promo.normalPrice != null) rows.push(["Harga normal", rupiah(promo.normalPrice)]);
  if (promo.promoPrice != null) rows.push(["Harga promo", rupiah(promo.promoPrice)]);
  if (promo.type === "CASHBACK" && promo.cashbackPercent) {
    rows.push(["Cashback", `${promo.cashbackPercent}%${promo.maxCashback ? `, maks. ${rupiah(promo.maxCashback)}` : ""}`]);
  }
  if (promo.type === "BUY_X_GET_Y" && promo.buyQuantity && promo.freeQuantity) {
    rows.push(["Ketentuan", `Beli ${promo.buyQuantity}, gratis ${promo.freeQuantity}`]);
  }
  if (promo.minPurchase != null) rows.push(["Minimal belanja", rupiah(promo.minPurchase)]);
  if (promo.minPeople != null) rows.push(["Minimal orang", `${promo.minPeople} orang`]);
  if (!rows.length) return null;

  return (
    <section className="glass panel stack" aria-labelledby="price-title">
      <h2 id="price-title">Harga & hitung biaya</h2>
      <dl className="price-list">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="muted">{label}</dt>
            <dd className={label === "Harga normal" && promo.promoPrice != null ? "strike" : ""}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="calc-box">
        <div className="calc-head">
          <span className="calc-label">Simulasi untuk</span>
          <div className="calc-stepper" role="group" aria-label="Jumlah orang">
            <button
              type="button"
              className="btn btn-ghost calc-step-btn"
              onClick={() => setPeople((n) => Math.max(1, n - 1))}
              disabled={people <= 1}
              aria-label="Kurangi jumlah orang"
            >
              <Minus size={14} aria-hidden="true" />
            </button>
            <span className="calc-people">{people} orang</span>
            <button
              type="button"
              className="btn btn-ghost calc-step-btn"
              onClick={() => setPeople((n) => Math.min(50, n + 1))}
              disabled={people >= 50}
              aria-label="Tambah jumlah orang"
            >
              <Plus size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {calc.applicable && calc.finalTotal != null ? (
          <div className="calc-result">
            <div>
              <span className="muted">Total bayar</span>
              <strong>{rupiah(calc.finalTotal)}</strong>
            </div>
            <div>
              <span className="muted">Per orang</span>
              <strong>{calc.pricePerPerson != null ? rupiah(calc.pricePerPerson) : "—"}</strong>
            </div>
            {calc.savingsTotal != null && calc.savingsTotal > 0 && (
              <div>
                <span className="muted">Hemat</span>
                <strong className="calc-save">
                  {rupiah(calc.savingsTotal)}
                  {calc.savingsPercent != null ? ` (${calc.savingsPercent}%)` : ""}
                </strong>
              </div>
            )}
          </div>
        ) : (
          <p className="muted calc-unavail">{calc.reason ?? "Harga belum bisa dihitung."}</p>
        )}
      </div>
    </section>
  );
}

function VoteBox({ promoId, initial }: { promoId: number; initial: VoteSummary }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [summary, setSummary] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function cast(isStillValid: boolean) {
    if (!user) {
      navigate(`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setBusy(true);
    try {
      const next = await catalogApi.vote(promoId, isStillValid);
      setSummary(next);
      toast("Terima kasih atas konfirmasimu");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass panel stack" aria-labelledby="vote-title">
      <h2 id="vote-title">Apakah promo masih berlaku?</h2>
      <p className="muted" style={{ fontSize: 13 }}>
        {summary.total > 0
          ? `${summary.validCount} mengatakan masih berlaku · ${summary.invalidCount} mengatakan tidak`
          : "Belum ada suara dari pengguna."}
      </p>
      <div className="vote-buttons">
        <button
          type="button"
          className={`btn ${summary.userVote === true ? "btn-primary" : "btn-ghost"}`}
          onClick={() => cast(true)}
          disabled={busy}
          aria-pressed={summary.userVote === true}
        >
          <ThumbsUp size={16} aria-hidden="true" />
          Masih berlaku ({summary.validCount})
        </button>
        <button
          type="button"
          className={`btn ${summary.userVote === false ? "btn-primary" : "btn-ghost"}`}
          onClick={() => cast(false)}
          disabled={busy}
          aria-pressed={summary.userVote === false}
        >
          <ThumbsDown size={16} aria-hidden="true" />
          Tidak berlaku ({summary.invalidCount})
        </button>
      </div>
    </section>
  );
}
