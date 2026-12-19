import { http, type Page } from "./client";
import type { Branch, Category, PaymentMethod, PromoChannel, PromoType, ReportAction, ReportCause, ReportReason, ReportStatus, SourceType, Weekday } from "./types";

export type PromoStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED" | "REMOVED";

export interface AdminBrand {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  description: string | null;
  tags: string[];
  categoryId: number;
  category: Category;
  branches: Branch[];
  _count: { promos: number };
}

export interface AdminPromo {
  id: number;
  title: string;
  headline: string;
  description: string | null;
  imageUrl: string | null;
  type: PromoType;
  status: PromoStatus;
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
  dailyStartTime: string | null;
  dailyEndTime: string | null;
  channel: PromoChannel;
  allBranches: boolean;
  terms: string[];
  exclusions: string[];
  sourceType: SourceType;
  sourceUrl: string | null;
  aiConfidence: number | null;
  aiIssues: string[];
  brand: { id: number; name: string; slug: string; logoUrl: string | null };
  category: Category;
  paymentMethods: PaymentMethod[];
  branches: Branch[];
}

export interface AdminPromoPayload {
  brandId: number;
  categoryId: number;
  title: string;
  headline: string;
  description?: string | null;
  type: PromoType;
  status?: PromoStatus;
  discountPercent?: number | null;
  buyQuantity?: number | null;
  freeQuantity?: number | null;
  cashbackPercent?: number | null;
  maxCashback?: number | null;
  normalPrice?: number | null;
  promoPrice?: number | null;
  minPurchase?: number | null;
  minPeople?: number | null;
  startsAt: string;
  endsAt: string;
  validDays?: Weekday[];
  channel?: PromoChannel;
  allBranches?: boolean;
  terms?: string[];
  exclusions?: string[];
  sourceType?: SourceType;
  sourceUrl?: string | null;
  paymentMethodIds?: number[];
  branchIds?: number[];
}

export const adminApi = {
  brands: () => http.get<{ data: AdminBrand[] }>("/admin/brands").then((r) => r.data),
  createBrand: (body: { name: string; slug: string; categoryId: number; description?: string | null; tags?: string[] }) =>
    http.post<{ data: AdminBrand }>("/admin/brands", body).then((r) => r.data),
  updateBrand: (id: number, body: Partial<{ name: string; slug: string; categoryId: number; description: string | null; tags: string[] }>) =>
    http.put<{ data: AdminBrand }>(`/admin/brands/${id}`, body).then((r) => r.data),

  createBranch: (brandId: number, body: { name: string; address: string; city: string; openTime?: string | null; closeTime?: string | null }) =>
    http.post<{ data: Branch }>(`/admin/brands/${brandId}/branches`, body).then((r) => r.data),
  updateBranch: (id: number, body: Partial<{ name: string; address: string; city: string; openTime: string | null; closeTime: string | null }>) =>
    http.put<{ data: Branch }>(`/admin/branches/${id}`, body).then((r) => r.data),

  promos: (query: { page?: number; limit?: number; status?: PromoStatus | ""; q?: string }) =>
    http.get<Page<AdminPromo>>("/admin/promos", query),
  createPromo: (body: AdminPromoPayload) =>
    http.post<{ data: AdminPromo }>("/admin/promos", body).then((r) => r.data),
  updatePromo: (id: number, body: Partial<AdminPromoPayload>) =>
    http.put<{ data: AdminPromo }>(`/admin/promos/${id}`, body).then((r) => r.data),
  updatePromoStatus: (id: number, status: PromoStatus) =>
    http.patch<{ data: AdminPromo }>(`/admin/promos/${id}/status`, { status }).then((r) => r.data),
  deletePromo: (id: number) => http.delete<void>(`/admin/promos/${id}`),
  reviewQueue: (query?: { page?: number; limit?: number }) => http.get<Page<AdminPromo>>("/admin/review", query),

  reports: (query: { status?: ReportStatus | ""; page?: number; limit?: number }) =>
    http.get<Page<AdminReportSummary>>("/admin/reports", query),
  reportDetail: (id: number) => http.get<{ data: AdminReportDetail }>(`/admin/reports/${id}`).then((r) => r.data),
  resolveReport: (
    id: number,
    body: {
      cause: ReportCause;
      action?: ReportAction;
      comment: string;
      includeSimilar: boolean;
      promoPatch?: Partial<{
        title: string;
        headline: string;
        discountPercent: number | null;
        normalPrice: number | null;
        promoPrice: number | null;
        endsAt: string;
      }>;
    },
  ) => http.post<{ data: AdminReportDetail }>(`/admin/reports/${id}/resolve`, body).then((r) => r.data),
};

export interface AdminReportSummary {
  id: number;
  reason: ReportReason;
  detail: string | null;
  status: ReportStatus;
  cause: ReportCause | null;
  action: ReportAction | null;
  adminComment: string | null;
  createdAt: string;
  resolvedAt: string | null;
  promoReportCount: number;
  user: { id: number; name: string; email: string };
  promo: {
    id: number;
    title: string;
    status: PromoStatus;
    brand: { id: number; name: string; slug: string };
  };
}

export interface AdminReportDetail {
  report: {
    id: number;
    reason: ReportReason;
    detail: string | null;
    status: ReportStatus;
    cause: ReportCause | null;
    action: ReportAction | null;
    adminComment: string | null;
    createdAt: string;
    resolvedAt: string | null;
    user: { id: number; name: string; email: string };
    resolvedBy: { id: number; name: string } | null;
    promo: AdminPromo & {
      brand: { id: number; name: string; slug: string; _count: { reminders: number } };
      _count: { savedBy: number };
    };
  };
  otherReports: Array<{
    id: number;
    reason: ReportReason;
    detail: string | null;
    status: ReportStatus;
    createdAt: string;
    user: { id: number; name: string; email: string };
  }>;
}
