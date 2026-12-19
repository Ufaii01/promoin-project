import type { NotificationType, Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

export const notificationRepository = {
  count(where: Prisma.NotificationWhereInput) {
    return prisma.notification.count({ where });
  },

  findMany(args: { where: Prisma.NotificationWhereInput; skip: number; take: number }) {
    return prisma.notification.findMany({
      ...args,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        promoId: true,
        reportId: true,
        readAt: true,
        createdAt: true,
        promo: {
          select: {
            id: true,
            title: true,
            status: true,
            brand: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });
  },

  findByIdForUser(id: number, userId: number) {
    return prisma.notification.findFirst({ where: { id, userId } });
  },

  markRead(id: number, now = new Date()) {
    return prisma.notification.update({
      where: { id },
      data: { readAt: now },
      select: { id: true, readAt: true },
    });
  },

  markAllRead(userId: number, now = new Date()) {
    return prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: now },
    });
  },

  findBrandFollowerIds(brandId: number) {
    return prisma.brandReminder.findMany({
      where: { brandId },
      select: { userId: true },
    });
  },

  createManyNotifications(
    rows: Array<{
      userId: number;
      promoId?: number | null;
      reportId?: number | null;
      type: NotificationType;
      dedupeKey: string;
      title: string;
      body: string;
    }>,
  ) {
    if (!rows.length) return Promise.resolve({ count: 0 });
    return prisma.notification.createMany({
      data: rows,
      skipDuplicates: true,
    });
  },

  autoSaveForFollowers(userIds: number[], promoId: number) {
    if (!userIds.length) return Promise.resolve({ count: 0 });
    return prisma.savedPromo.createMany({
      data: userIds.map((userId) => ({ userId, promoId, origin: "BRAND_REMINDER" as const })),
      skipDuplicates: true,
    });
  },
};
