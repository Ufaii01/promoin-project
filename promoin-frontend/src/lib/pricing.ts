import type { PriceCalculation, PromoType } from "../api/types";

export interface PriceInput {
  type: PromoType;
  discountPercent: number | null;
  buyQuantity: number | null;
  freeQuantity: number | null;
  cashbackPercent: number | null;
  maxCashback: number | null;
  normalPrice: number | null;
  promoPrice: number | null;
  minPurchase?: number | null;
  minPeople?: number | null;
}

/** Perhitungan harga promo untuk N orang (Q1/Q6), sama dengan backend. */
export function calculatePromoPrice(p: PriceInput, people: number): PriceCalculation {
  const n = Math.max(1, Math.floor(people));
  const minPeople = p.minPeople ?? null;
  const minPurchase = p.minPurchase ?? null;

  if (minPeople != null && n < minPeople) {
    return {
      applicable: false,
      reason: `Minimal ${minPeople} orang`,
      normalTotal: p.normalPrice != null ? p.normalPrice * n : null,
      finalTotal: null,
      pricePerPerson: null,
      savingsTotal: null,
      savingsPercent: null,
    };
  }

  const normalTotal = p.normalPrice != null ? p.normalPrice * n : null;

  if (minPurchase != null && normalTotal != null && normalTotal < minPurchase) {
    return {
      applicable: false,
      reason: `Minimal belanja Rp${minPurchase.toLocaleString("id-ID")}`,
      normalTotal,
      finalTotal: null,
      pricePerPerson: null,
      savingsTotal: null,
      savingsPercent: null,
    };
  }

  let finalTotal: number | null = null;

  switch (p.type) {
    case "PERCENT_DISCOUNT": {
      if (p.normalPrice == null || p.discountPercent == null) {
        return unavailable("Harga normal belum tersedia", normalTotal);
      }
      finalTotal = Math.round(p.normalPrice * n * (1 - p.discountPercent / 100));
      break;
    }
    case "BUY_X_GET_Y": {
      const x = p.buyQuantity ?? 0;
      const y = p.freeQuantity ?? 0;
      if (p.normalPrice == null || x <= 0 || y <= 0) {
        return unavailable("Data harga belum lengkap", normalTotal);
      }
      const paidPortions = Math.floor(n / (x + y)) * x + Math.min(n % (x + y), x);
      finalTotal = p.normalPrice * paidPortions;
      break;
    }
    case "CASHBACK": {
      if (p.normalPrice == null || p.cashbackPercent == null) {
        return unavailable("Harga normal belum tersedia", normalTotal);
      }
      const total = p.normalPrice * n;
      let cashback = Math.round((total * p.cashbackPercent) / 100);
      if (p.maxCashback != null) cashback = Math.min(cashback, p.maxCashback);
      finalTotal = total - cashback;
      break;
    }
    case "SPECIAL_PRICE": {
      if (p.promoPrice == null) {
        return unavailable("Harga promo belum tersedia", normalTotal);
      }
      finalTotal = p.promoPrice * n;
      break;
    }
  }

  const pricePerPerson = Math.round(finalTotal / n);
  const savingsTotal = normalTotal != null ? Math.max(0, normalTotal - finalTotal) : null;
  const pct = normalTotal != null && normalTotal > 0 && savingsTotal != null
    ? Math.round((savingsTotal / normalTotal) * 100)
    : null;

  return {
    applicable: true,
    reason: null,
    normalTotal,
    finalTotal,
    pricePerPerson,
    savingsTotal,
    savingsPercent: pct,
  };
}

function unavailable(reason: string, normalTotal: number | null): PriceCalculation {
  return {
    applicable: false,
    reason,
    normalTotal,
    finalTotal: null,
    pricePerPerson: null,
    savingsTotal: null,
    savingsPercent: null,
  };
}
