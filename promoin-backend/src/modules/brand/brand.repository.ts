import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { promoCardSelect } from "../promo/promo.repository";

export const brandRepository = {
  findBySlug(slug: string) {
    return prisma.brand.findUnique({
      where: { slug },
      select: {
        id: true, name: true, slug: true, logoUrl: true, description: true, tags: true,
        category: { select: { id: true, name: true, slug: true } },
        branches: {
          select: { id: true, name: true, address: true, city: true, latitude: true, longitude: true, openTime: true, closeTime: true },
          orderBy: [{ city: "asc" }, { name: "asc" }],
        },
        sources: { where: { isActive: true, type: { in: ["INSTAGRAM", "WEBSITE"] } }, select: { type: true, handleOrUrl: true } },
      },
    });
  },

  countPromos(where: Prisma.PromoWhereInput) {
    return prisma.promo.count({ where });
  },

  findPromoCards(args: { where: Prisma.PromoWhereInput; orderBy: Prisma.PromoOrderByWithRelationInput[]; skip: number; take: number }) {
    return prisma.promo.findMany({ ...args, select: promoCardSelect });
  },
};
