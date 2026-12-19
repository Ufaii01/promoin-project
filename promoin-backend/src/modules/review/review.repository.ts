import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { promoAdminSelect } from "../promo/promo.admin.repository";

export const reviewRepository = {
  count(where: Prisma.PromoWhereInput) {
    return prisma.promo.count({ where });
  },

  findMany(args: { where: Prisma.PromoWhereInput; skip: number; take: number }) {
    return prisma.promo.findMany({
      ...args,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: promoAdminSelect,
    });
  },
};
