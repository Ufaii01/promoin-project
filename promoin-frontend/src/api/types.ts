export type PromoType = "PERCENT_DISCOUNT" | "BUY_X_GET_Y" | "CASHBACK" | "SPECIAL_PRICE";
export type PromoSort = "newest" | "ending" | "discount";
export type Weekday = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  slug: string;
  type: "EWALLET" | "DEBIT_CARD" | "CREDIT_CARD" | "CASH" | "OTHER";
}

export interface BrandRef {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface PromoCard {
  id: number;
  title: string;
  headline: string;
  imageUrl: string | null;
  type: PromoType;
  discountPercent: number | null;
  buyQuantity: number | null;
  freeQuantity: number | null;
  cashbackPercent: number | null;
  maxCashback: number | null;
  normalPrice: number | null;
  promoPrice: number | null;
  minPurchase: number | null;
  minPeople: number | null;
  startsAt: string;
  endsAt: string;
  validDays: Weekday[];
  channel: "ALL" | "DINE_IN" | "TAKE_AWAY" | "DELIVERY" | "ONLINE";
  brand: BrandRef;
  category: Category;
  paymentMethods: PaymentMethod[];
  savingsPercent: number | null;
}

export interface PromoListQuery {
  page?: number;
  limit?: number;
  category?: string;
  paymentMethod?: string;
  type?: string;
  validOn?: string;
  q?: string;
  sort?: PromoSort;
}

export interface Branch {
  id: number;
  name: string;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  openTime: string | null;
  closeTime: string | null;
}

export type SourceType = "INSTAGRAM" | "WEBSITE" | "BANK_EWALLET" | "MANUAL";

export interface PromoDetail extends Omit<PromoCard, "brand"> {
  description: string | null;
  dailyStartTime: string | null;
  dailyEndTime: string | null;
  allBranches: boolean;
  terms: string[];
  exclusions: string[];
  sourceType: SourceType;
  sourceUrl: string | null;
  sourcePostedAt: string | null;
  checkedAt: string | null;
  updatedAt: string;
  brand: BrandRef & { description: string | null };
  branches: Branch[];
  isEnded: boolean;
  hasStarted: boolean;
}

export interface BrandDetail extends BrandRef {
  description: string | null;
  tags: string[];
  category: Category;
  branches: Branch[];
  links: Array<{ type: "INSTAGRAM" | "WEBSITE"; url: string }>;
  activePromoCount: number;
  historyPromoCount: number;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  hasPassword: boolean;
  hasGoogle: boolean;
}

export interface Session {
  token: string;
  user: User;
}

export interface SavedPromoCard extends PromoCard {
  savedAt: string;
  origin: "MANUAL" | "BRAND_REMINDER";
}

export interface CalendarMonth {
  month: string;
  days: Array<{ date: string; count: number; promoIds: number[] }>;
  promos: SavedPromoCard[];
  /** Libur nasional di bulan ini ("tanggal spesial"). */
  holidays: Array<{ date: string; name: string }>;
}

export interface FollowedBrand extends BrandRef {
  category: { name: string; slug: string };
  activePromoCount: number;
  followedAt: string;
}
