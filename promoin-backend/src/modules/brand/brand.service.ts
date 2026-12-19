import type { Prisma } from "../../generated/prisma/client";
import { notFound } from "../../common/errors/http-error";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { publicPromoWhere, toPromoCard } from "../promo/promo.service";
import { brandRepository } from "./brand.repository";

export type BrandPromoStatus = "active" | "history";

/** Riwayat = promo PUBLISHED yang sudah lewat endsAt (PRD: tetap muncul di riwayat brand). */
function promoWhere(brandId: number, status: BrandPromoStatus, now: Date): Prisma.PromoWhereInput {
  return status === "active"
    ? { brandId, ...publicPromoWhere(now) }
    : { brandId, status: "PUBLISHED", endsAt: { lte: now } };
}

function sourceUrl(type: "INSTAGRAM" | "WEBSITE" | string, handleOrUrl: string) {
  if (/^https?:\/\//.test(handleOrUrl)) return handleOrUrl;
  return type === "INSTAGRAM" ? `https://www.instagram.com/${handleOrUrl.replace(/^@/, "")}/` : `https://${handleOrUrl}`;
}

async function findBrandOr404(slug: string) {
  const brand = await brandRepository.findBySlug(slug);
  if (!brand) throw notFound("Brand tidak ditemukan");
  return brand;
}

export const brandService = {
  async getBySlug(slug: string, now = new Date()) {
    const { sources, branches, ...brand } = await findBrandOr404(slug);
    const [activePromoCount, historyPromoCount] = await Promise.all([
      brandRepository.countPromos(promoWhere(brand.id, "active", now)),
      brandRepository.countPromos(promoWhere(brand.id, "history", now)),
    ]);
    return {
      ...brand,
      branches: branches.map((b) => ({
        ...b,
        latitude: b.latitude == null ? null : Number(b.latitude),
        longitude: b.longitude == null ? null : Number(b.longitude),
      })),
      links: sources.map((s) => ({ type: s.type, url: sourceUrl(s.type, s.handleOrUrl) })),
      activePromoCount,
      historyPromoCount,
    };
  },

  async listPromos(slug: string, status: BrandPromoStatus, page: PageQuery, now = new Date()) {
    const brand = await findBrandOr404(slug);
    const where = promoWhere(brand.id, status, now);
    const orderBy: Prisma.PromoOrderByWithRelationInput[] =
      status === "active" ? [{ endsAt: "asc" }, { id: "asc" }] : [{ endsAt: "desc" }, { id: "desc" }];
    const [rows, total] = await Promise.all([
      brandRepository.findPromoCards({ where, orderBy, ...toSkipTake(page) }),
      brandRepository.countPromos(where),
    ]);
    return paginate(rows.map(toPromoCard), total, page);
  },
};
