import type { PromoCard, PromoType, Weekday } from "../api/types";

const TZ = "Asia/Jakarta";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const PROMO_TYPE_LABEL: Record<PromoType, string> = {
  PERCENT_DISCOUNT: "Diskon",
  BUY_X_GET_Y: "Beli X Gratis Y",
  CASHBACK: "Cashback",
  SPECIAL_PRICE: "Harga spesial",
};

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  MON: "Sen", TUE: "Sel", WED: "Rab", THU: "Kam", FRI: "Jum", SAT: "Sab", SUN: "Min",
};

export function rupiah(value: number): string {
  return "Rp" + value.toLocaleString("id-ID");
}

/** Rp45 rb, Rp1,4 jt */
export function rupiahShort(value: number): string {
  if (value >= 1_000_000) return `Rp${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  if (value >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
  return rupiah(value);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }): string {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...opts }).format(new Date(iso));
}

export function formatPeriod(startsAt: string, endsAt: string): string {
  return `${formatDate(startsAt)} – ${formatDate(endsAt, { day: "numeric", month: "short", year: "numeric" })}`;
}

/** Tanggal WIB YYYY-MM-DD. */
export function wibDateKey(date: Date): string {
  return new Date(date.getTime() + 7 * HOUR).toISOString().slice(0, 10);
}

/** Label sisa waktu: "Berakhir 3 hari lagi", "Berakhir dalam 5 jam", "Mulai 22 Des". */
export function timeLabel(startsAt: string, endsAt: string, now = new Date()): { text: string; urgent: boolean } {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (end <= now) return { text: "Sudah berakhir", urgent: false };
  if (start > now) return { text: `Mulai ${formatDate(startsAt)}`, urgent: false };
  const msLeft = end.getTime() - now.getTime();
  if (msLeft < DAY) {
    const hours = Math.max(1, Math.floor(msLeft / HOUR));
    return { text: `Berakhir dalam ${hours} jam`, urgent: true };
  }
  const days = Math.round((Date.parse(wibDateKey(end)) - Date.parse(wibDateKey(now))) / DAY);
  return { text: `Berakhir ${days} hari lagi`, urgent: days <= 2 };
}

/** Teks besar di kartu: "30%", "Beli 1 Gratis 1", "Rp119 rb". */
export function promoValue(p: Pick<PromoCard, "type" | "discountPercent" | "buyQuantity" | "freeQuantity" | "cashbackPercent" | "promoPrice">): string {
  switch (p.type) {
    case "PERCENT_DISCOUNT":
      return p.discountPercent ? `${p.discountPercent}%` : "Diskon";
    case "BUY_X_GET_Y":
      return p.buyQuantity && p.freeQuantity ? `Beli ${p.buyQuantity} Gratis ${p.freeQuantity}` : "Gratis";
    case "CASHBACK":
      return p.cashbackPercent ? `${p.cashbackPercent}%` : "Cashback";
    case "SPECIAL_PRICE":
      return p.promoPrice != null ? rupiahShort(p.promoPrice) : "Harga spesial";
  }
}

export const CHANNEL_LABEL: Record<PromoCard["channel"], string> = {
  ALL: "Semua layanan",
  DINE_IN: "Makan di tempat",
  TAKE_AWAY: "Bawa pulang",
  DELIVERY: "Pesan antar",
  ONLINE: "Online",
};

export const SOURCE_LABEL: Record<string, string> = {
  INSTAGRAM: "Instagram brand",
  WEBSITE: "Website brand",
  BANK_EWALLET: "Halaman promo bank / e-wallet",
  MANUAL: "Diinput admin",
};

export const WEEK_ORDER: Weekday[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

/** "14.00" dari "14:00" */
export const clock = (time: string) => time.replace(":", ".");
