import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

/** Kolom yang dibutuhkan kartu promo di katalog. */
export const promoCardSelect = {
  id: true,
  title: true,
  headline: true,
  imageUrl: true,
  type: true,
  discountPercent: true,
  buyQuantity: true,
  freeQuantity: true,
  cashbackPercent: true,
  maxCashback: true,
  normalPrice: true,
  promoPrice: true,
  minPurchase: true,
  minPeople: true,
  startsAt: true,
  endsAt: true,
  validDays: true,
  channel: true,
  createdAt: true,
  brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
  category: { select: { id: true, name: true, slug: true } },
  paymentMethods: { select: { paymentMethod: { select: { id: true, name: true, slug: true, type: true } } } },
} satisfies Prisma.PromoSelect;

export type PromoCardRow = Prisma.PromoGetPayload<{ select: typeof promoCardSelect }>;

export const promoRepository = {
  count(where: Prisma.PromoWhereInput) {
    return prisma.promo.count({ where });
  },

  findCards(args: { where: Prisma.PromoWhereInput; orderBy: Prisma.PromoOrderByWithRelationInput[]; skip: number; take: number }) {
    return prisma.promo.findMany({ ...args, select: promoCardSelect });
  },

  findCardsByIds(ids: number[]) {
    return prisma.promo.findMany({ where: { id: { in: ids } }, select: promoCardSelect });
  },

  /** Kolom harga semua promo yang cocok, untuk diurutkan berdasarkan persen hemat. */
  findPriceFields(where: Prisma.PromoWhereInput) {
    return prisma.promo.findMany({
      where,
      select: {
        id: true, type: true, discountPercent: true, buyQuantity: true, freeQuantity: true,
        cashbackPercent: true, maxCashback: true, normalPrice: true, promoPrice: true, endsAt: true,
      },
    });
  },
};

const branchSelect = {
  id: true, name: true, address: true, city: true, latitude: true, longitude: true, openTime: true, closeTime: true,
} satisfies Prisma.BranchSelect;

/** Semua kolom untuk halaman detail promo. */
export const promoDetailSelect = {
  ...promoCardSelect,
  description: true,
  status: true,
  maxCashback: true,
  dailyStartTime: true,
  dailyEndTime: true,
  allBranches: true,
  terms: true,
  exclusions: true,
  sourceType: true,
  sourceUrl: true,
  sourcePostedAt: true,
  checkedAt: true,
  updatedAt: true,
  brand: {
    select: {
      id: true, name: true, slug: true, logoUrl: true, description: true,
      branches: { select: branchSelect, orderBy: [{ city: "asc" }, { name: "asc" }] },
    },
  },
  branches: { select: { branch: { select: branchSelect } } },
} satisfies Prisma.PromoSelect;

export type PromoDetailRow = Prisma.PromoGetPayload<{ select: typeof promoDetailSelect }>;

export const promoDetailRepository = {
  findById(id: number) {
    return prisma.promo.findUnique({ where: { id }, select: promoDetailSelect });
  },
};
