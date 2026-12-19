import { http, type Page } from "./client";
import type { BrandDetail, Category, PaymentMethod, PromoCard, PromoDetail, PromoListQuery } from "./types";

export const catalogApi = {
  categories: () => http.get<{ data: Category[] }>("/categories").then((r) => r.data),
  paymentMethods: () => http.get<{ data: PaymentMethod[] }>("/payment-methods").then((r) => r.data),
  promos: (query: PromoListQuery) => http.get<Page<PromoCard>>("/promos", { ...query }),
  promo: (id: number) => http.get<{ data: PromoDetail }>(`/promos/${id}`).then((r) => r.data),
  brand: (slug: string) => http.get<{ data: BrandDetail }>(`/brands/${encodeURIComponent(slug)}`).then((r) => r.data),
  brandPromos: (slug: string, query: { status: "active" | "history"; page?: number; limit?: number }) =>
    http.get<Page<PromoCard>>(`/brands/${encodeURIComponent(slug)}/promos`, query),
};
