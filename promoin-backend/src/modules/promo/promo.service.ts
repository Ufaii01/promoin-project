import type { Prisma } from "../../generated/prisma/client";
import { savingsPercent } from "../../common/domain/pricing";
import { wibDayRange } from "../../common/domain/time";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { notFound } from "../../common/errors/http-error";
import { voteRepository } from "../vote/vote.repository";
import { promoDetailRepository, promoRepository, type PromoCardRow } from "./promo.repository";

export type PromoSort = "newest" | "ending" | "discount";
export type PromoTypeCode = PromoCardRow["type"];

export interface PromoListFilter extends PageQuery {
  categories: string[];
  paymentMethods: string[];
  types: PromoTypeCode[];
  validOn?: string;
  q?: string;
  sort: PromoSort;
}

/** Syarat dasar promo publik: PUBLISHED dan belum berakhir. */
export function publicPromoWhere(now = new Date()): Prisma.PromoWhereInput {
  return { status: "PUBLISHED", endsAt: { gt: now } };
}

function buildWhere(f: PromoListFilter, now: Date): Prisma.PromoWhereInput {
  const and: Prisma.PromoWhereInput[] = [publicPromoWhere(now)];

  if (f.categories.length) and.push({ category: { slug: { in: f.categories } } });
  if (f.types.length) and.push({ type: { in: f.types } });
  if (f.paymentMethods.length) {
    and.push({ paymentMethods: { some: { paymentMethod: { slug: { in: f.paymentMethods } } } } });
  }
  if (f.validOn) {
    const { start, end, weekday } = wibDayRange(f.validOn);
    and.push(
      { startsAt: { lt: end } },
      { endsAt: { gt: start } },
      // validDays kosong berarti berlaku setiap hari.
      { OR: [{ validDays: { has: weekday } }, { validDays: { isEmpty: true } }] },
    );
  }
  if (f.q) {
    const contains = { contains: f.q, mode: "insensitive" as const };
    and.push({ OR: [{ title: contains }, { headline: contains }, { brand: { name: contains } }] });
  }
  return { AND: and };
}

export function toPromoCard(row: PromoCardRow) {
  const { paymentMethods, ...rest } = row;
  return {
    ...rest,
    paymentMethods: paymentMethods.map((p) => p.paymentMethod),
    savingsPercent: savingsPercent(row),
  };
}

export type PromoCard = ReturnType<typeof toPromoCard>;

export const promoService = {
  async list(f: PromoListFilter, now = new Date()) {
    const where = buildWhere(f, now);
    const { skip, take } = toSkipTake(f);

    if (f.sort === "discount") {
      // Persen hemat dihitung di kode, jadi urutkan di memori lalu ambil satu halaman.
      const rows = await promoRepository.findPriceFields(where);
      const ranked = rows
        .map((r) => ({ id: r.id, endsAt: r.endsAt.getTime(), savings: savingsPercent(r) }))
        .sort((a, b) => (b.savings ?? -1) - (a.savings ?? -1) || a.endsAt - b.endsAt || a.id - b.id);
      const pageIds = ranked.slice(skip, skip + take).map((r) => r.id);
      const cards = await promoRepository.findCardsByIds(pageIds);
      const byId = new Map(cards.map((c) => [c.id, c]));
      const data = pageIds.map((id) => toPromoCard(byId.get(id)!));
      return paginate(data, rows.length, f);
    }

    const orderBy: Prisma.PromoOrderByWithRelationInput[] =
      f.sort === "ending" ? [{ endsAt: "asc" }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "desc" }];
    const [rows, total] = await Promise.all([
      promoRepository.findCards({ where, orderBy, skip, take }),
      promoRepository.count(where),
    ]);
    return paginate(rows.map(toPromoCard), total, f);
  },
};

/**
 * Detail publik: hanya PUBLISHED. Promo yang sudah lewat endsAt tetap bisa dibuka
 * (ditandai `isEnded`) karena muncul di riwayat brand. DRAFT, ARCHIVED, REMOVED → 404.
 */
export async function getPublicPromoDetail(id: number, userId?: number, now = new Date()) {
  const row = await promoDetailRepository.findById(id);
  if (!row || row.status !== "PUBLISHED") throw notFound("Promo tidak ditemukan");

  const voteSummary = await voteRepository.getSummary(id, userId);

  const { brand, branches, paymentMethods, status: _status, ...rest } = row;
  const { branches: brandBranches, ...brandInfo } = brand;
  const toBranch = (b: (typeof brandBranches)[number]) => ({
    ...b,
    latitude: b.latitude == null ? null : Number(b.latitude),
    longitude: b.longitude == null ? null : Number(b.longitude),
  });

  return {
    ...rest,
    brand: brandInfo,
    paymentMethods: paymentMethods.map((p) => p.paymentMethod),
    // allBranches → semua cabang brand; selain itu hanya cabang yang dipilih.
    branches: (row.allBranches ? brandBranches : branches.map((b) => b.branch)).map(toBranch),
    savingsPercent: savingsPercent(row),
    isEnded: row.endsAt <= now,
    hasStarted: row.startsAt <= now,
    voteSummary,
  };
}
