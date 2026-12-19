import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { promoCardSelect } from "../promo/promo.repository";

export const savedPromoRepository = {
  findPromoStatus: (promoId: number) =>
    prisma.promo.findUnique({ where: { id: promoId }, select: { id: true, status: true, endsAt: true } }),

  find: (userId: number, promoId: number) =>
    prisma.savedPromo.findUnique({ where: { userId_promoId: { userId, promoId } } }),

  create: (userId: number, promoId: number) =>
    prisma.savedPromo.create({ data: { userId, promoId, origin: "MANUAL" } }),

  delete: (userId: number, promoId: number) => prisma.savedPromo.deleteMany({ where: { userId, promoId } }),

  count: (where: Prisma.SavedPromoWhereInput) => prisma.savedPromo.count({ where }),

  findMany: (args: { where: Prisma.SavedPromoWhereInput; orderBy: Prisma.SavedPromoOrderByWithRelationInput[]; skip: number; take: number }) =>
    prisma.savedPromo.findMany({ ...args, select: { origin: true, createdAt: true, promo: { select: promoCardSelect } } }),

  findIds: (where: Prisma.SavedPromoWhereInput) =>
    prisma.savedPromo.findMany({ where, select: { promoId: true }, orderBy: { promoId: "asc" } }),
};
