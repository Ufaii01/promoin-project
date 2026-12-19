export type PromoType = "PERCENT_DISCOUNT" | "BUY_X_GET_Y" | "CASHBACK" | "SPECIAL_PRICE";
export type PromoChannel = "ALL" | "DINE_IN" | "TAKE_AWAY" | "DELIVERY" | "ONLINE";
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
  channel: PromoChannel;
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

export interface VoteSummary {
  validCount: number;
  invalidCount: number;
  total: number;
  userVote: boolean | null;
}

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
  voteSummary: VoteSummary;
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

export interface PriceCalculation {
  applicable: boolean;
  reason: string | null;
  normalTotal: number | null;
  finalTotal: number | null;
  pricePerPerson: number | null;
  savingsTotal: number | null;
  savingsPercent: number | null;
}

export interface ComparePromo extends PromoCard {
  terms: string[];
  exclusions: string[];
}

export interface CompareItem {
  promo: ComparePromo;
  calculation: PriceCalculation;
  isCheapest: boolean;
}

export interface CompareResult {
  people: number;
  cheapestPromoIds: number[];
  items: CompareItem[];
}

export type NotificationType =
  | "PROMO_ENDING"
  | "NEW_PROMO"
  | "PROMO_STARTING"
  | "PROMO_ENDED"
  | "REPORT_RESOLVED"
  | "PROMO_UPDATED"
  | "PROMO_REMOVED";

export type NotificationFilter = "all" | "unread" | "ending" | "new" | "report";

export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  promoId: number | null;
  reportId: number | null;
  readAt: string | null;
  createdAt: string;
  promo: {
    id: number;
    title: string;
    status: string;
    brand: { id: number; name: string; slug: string };
  } | null;
}

export type ReportReason = "NOT_MATCHING" | "EXPIRED" | "CANNOT_USE" | "WRONG_INFO" | "OTHER";
export type ReportStatus = "OPEN" | "RESOLVED";
export type ReportCause = "SYSTEM_ERROR" | "NOT_SYSTEM_ERROR";
export type ReportAction = "FIXED" | "REMOVED" | "NONE";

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
