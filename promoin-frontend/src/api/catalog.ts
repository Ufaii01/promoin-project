import { http, type Page } from "./client";
import type { BrandDetail, Category, CompareResult, PaymentMethod, PromoCard, PromoDetail, PromoListQuery, ReportReason, VoteSummary } from "./types";

export const catalogApi = {
  categories: () => http.get<{ data: Category[] }>("/categories").then((r) => r.data),
  paymentMethods: () => http.get<{ data: PaymentMethod[] }>("/payment-methods").then((r) => r.data),
  promos: (query: PromoListQuery) => http.get<Page<PromoCard>>("/promos", { ...query }),
  promo: (id: number) => http.get<{ data: PromoDetail }>(`/promos/${id}`).then((r) => r.data),
  vote: (id: number, isStillValid: boolean) =>
    http.put<{ data: { promoId: number; isStillValid: boolean; summary: VoteSummary } }>(`/promos/${id}/vote`, { isStillValid }).then((r) => r.data.summary),
  report: (id: number, body: { reason: ReportReason; detail?: string }) =>
    http.post<{ data: { id: number } }>(`/promos/${id}/reports`, body).then((r) => r.data),
  compare: (promoIds: number[], people: number) =>
    http.post<{ data: CompareResult }>("/promos/compare", { promoIds, people }).then((r) => r.data),
  brand: (slug: string) => http.get<{ data: BrandDetail }>(`/brands/${encodeURIComponent(slug)}`).then((r) => r.data),
  brandPromos: (slug: string, query: { status: "active" | "history"; page?: number; limit?: number }) =>
    http.get<Page<PromoCard>>(`/brands/${encodeURIComponent(slug)}/promos`, query),
};
