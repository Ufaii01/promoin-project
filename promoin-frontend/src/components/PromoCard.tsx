import { Clock, CreditCard } from "lucide-react";
import { Link } from "react-router";
import type { PromoCard as Promo } from "../api/types";
import { formatPeriod, PROMO_TYPE_LABEL, promoValue, timeLabel } from "../lib/format";
import { CompareButton } from "./CompareButton";
import { SaveButton } from "./SaveButton";
import "./promo-card.css";

export function PromoCard({ promo, showSave = true }: { promo: Promo; showSave?: boolean }) {
  const time = timeLabel(promo.startsAt, promo.endsAt);
  const ended = new Date(promo.endsAt) <= new Date();
  const payments = promo.paymentMethods;

  return (
    <article className={`promo-card glass accent-${promo.type}`}>
      <div className="promo-card-top">
        <span className={`badge type-${promo.type}`}>{PROMO_TYPE_LABEL[promo.type]}</span>
        <span className="promo-card-brand">{promo.brand.name}</span>
      </div>

      <p className="promo-card-value">{promoValue(promo)}</p>

      <h3 className="promo-card-title">
        <Link to={`/promo/${promo.id}`} className="stretched-link">
          {promo.title}
        </Link>
      </h3>
      <p className="promo-card-headline muted">{promo.headline}</p>

      <div className="promo-card-meta">
        <span className="muted">{formatPeriod(promo.startsAt, promo.endsAt)}</span>
        {payments.length > 0 && (
          <span className="promo-card-pay">
            <CreditCard size={14} aria-hidden="true" />
            {payments.slice(0, 2).map((m) => m.name).join(", ")}
            {payments.length > 2 && ` +${payments.length - 2}`}
          </span>
        )}
      </div>

      {showSave && !ended && (
        <div className="promo-card-save">
          <SaveButton promoId={promo.id} title={promo.title} />
        </div>
      )}

      <div className="promo-card-footer">
        <p className={`promo-card-time${time.urgent ? " urgent" : ""}`}>
          <Clock size={14} aria-hidden="true" />
          {time.text}
        </p>
        {!ended && (
          <div className="promo-card-compare">
            <CompareButton promoId={promo.id} title={promo.title} brandName={promo.brand.name} />
          </div>
        )}
      </div>
    </article>
  );
}

export function PromoCardSkeleton() {
  return <div className="skeleton promo-card-skeleton" aria-hidden="true" />;
}
