import { prisma } from "../../lib/prisma";

export const voteRepository = {
  findPromoStatus(promoId: number) {
    return prisma.promo.findUnique({ where: { id: promoId }, select: { id: true, status: true } });
  },

  upsert(userId: number, promoId: number, isStillValid: boolean) {
    return prisma.promoVote.upsert({
      where: { userId_promoId: { userId, promoId } },
      create: { userId, promoId, isStillValid },
      update: { isStillValid },
    });
  },

  async getSummary(promoId: number, userId?: number) {
    const [validCount, invalidCount, own] = await Promise.all([
      prisma.promoVote.count({ where: { promoId, isStillValid: true } }),
      prisma.promoVote.count({ where: { promoId, isStillValid: false } }),
      userId ? prisma.promoVote.findUnique({ where: { userId_promoId: { userId, promoId } }, select: { isStillValid: true } }) : null,
    ]);
    return {
      validCount,
      invalidCount,
      total: validCount + invalidCount,
      userVote: own ? own.isStillValid : null,
    };
  },
};
