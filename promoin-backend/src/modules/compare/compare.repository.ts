import { prisma } from "../../lib/prisma";
import { publicPromoWhere } from "../promo/promo.service";

export const compareRepository = {
  findActiveByIds(ids: number[], now = new Date()) {
    return prisma.promo.findMany({
      where: {
        id: { in: ids },
        ...publicPromoWhere(now),
      },
      select: {
        id: true,
        title: true,
        headline: true,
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
        terms: true,
        exclusions: true,
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
        category: { select: { id: true, name: true, slug: true } },
        paymentMethods: { select: { paymentMethod: { select: { id: true, name: true, slug: true, type: true } } } },
      },
    });
  },
};
