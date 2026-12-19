/**
 * Perhitungan harga promo dengan kode biasa (FR-11), bukan AI.
 * Semua harga dalam rupiah bulat.
 */
export interface PriceFields {
  type: "PERCENT_DISCOUNT" | "BUY_X_GET_Y" | "CASHBACK" | "SPECIAL_PRICE";
  discountPercent: number | null;
  buyQuantity: number | null;
  freeQuantity: number | null;
  cashbackPercent: number | null;
  maxCashback: number | null;
  normalPrice: number | null;
  promoPrice: number | null;
}

/**
 * Persen hemat untuk satu orang/porsi, dipakai untuk urutan "diskon terbesar".
 * null jika datanya tidak cukup untuk dihitung (ditaruh paling bawah).
 * Rumus ini usulan Q3 di BACKLOG.md.
 */
export function savingsPercent(p: PriceFields): number | null {
  switch (p.type) {
    case "PERCENT_DISCOUNT":
      return p.discountPercent ?? null;
    case "BUY_X_GET_Y": {
      const buy = p.buyQuantity ?? 0;
      const free = p.freeQuantity ?? 0;
      return buy > 0 && free > 0 ? Math.round((free / (buy + free)) * 100) : null;
    }
    case "CASHBACK": {
      if (!p.cashbackPercent) return null;
      if (!p.normalPrice) return p.cashbackPercent;
      let cashback = (p.normalPrice * p.cashbackPercent) / 100;
      if (p.maxCashback != null) cashback = Math.min(cashback, p.maxCashback);
      return Math.round((cashback / p.normalPrice) * 100);
    }
    case "SPECIAL_PRICE":
      return p.normalPrice && p.promoPrice != null && p.normalPrice > p.promoPrice
        ? Math.round(((p.normalPrice - p.promoPrice) / p.normalPrice) * 100)
        : null;
  }
}
