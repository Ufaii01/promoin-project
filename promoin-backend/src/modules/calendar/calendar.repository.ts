import { prisma } from "../../lib/prisma";
import { promoCardSelect } from "../promo/promo.repository";

export const calendarRepository = {
  /** Promo tersimpan (PUBLISHED) yang periodenya bersinggungan dengan rentang waktu. */
  findSavedInRange(userId: number, start: Date, end: Date) {
    return prisma.savedPromo.findMany({
      where: { userId, promo: { status: "PUBLISHED", startsAt: { lt: end }, endsAt: { gt: start } } },
      select: { createdAt: true, origin: true, promo: { select: promoCardSelect } },
      orderBy: [{ promo: { startsAt: "asc" } }, { promoId: "asc" }],
    });
  },
};
