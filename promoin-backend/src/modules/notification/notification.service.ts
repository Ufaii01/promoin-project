import type { NotificationType, Prisma } from "../../generated/prisma/client";
import { notFound } from "../../common/errors/http-error";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { notificationRepository } from "./notification.repository";

export type NotificationFilter = "all" | "unread" | "ending" | "new" | "report";

const FILTER_TYPES: Record<Exclude<NotificationFilter, "all" | "unread">, NotificationType[]> = {
  ending: ["PROMO_ENDING", "PROMO_ENDED"],
  new: ["NEW_PROMO", "PROMO_STARTING"],
  report: ["REPORT_RESOLVED", "PROMO_UPDATED", "PROMO_REMOVED"],
};

export const notificationService = {
  async list(userId: number, filter: NotificationFilter, page: PageQuery) {
    const where: Prisma.NotificationWhereInput = { userId };
    if (filter === "unread") {
      where.readAt = null;
    } else if (filter !== "all") {
      where.type = { in: FILTER_TYPES[filter] };
    }

    const { skip, take } = toSkipTake(page);
    const [rows, total] = await Promise.all([
      notificationRepository.findMany({ where, skip, take }),
      notificationRepository.count(where),
    ]);
    return paginate(rows, total, page);
  },

  async unreadCount(userId: number) {
    const count = await notificationRepository.count({ userId, readAt: null });
    return { count };
  },

  async markRead(userId: number, id: number) {
    const row = await notificationRepository.findByIdForUser(id, userId);
    if (!row) throw notFound("Notifikasi tidak ditemukan");
    if (row.readAt) return { id: row.id, readAt: row.readAt };
    return notificationRepository.markRead(id);
  },

  async markAllRead(userId: number) {
    const res = await notificationRepository.markAllRead(userId);
    return { updated: res.count };
  },

  /**
   * Dipanggil saat promo terbit (status menjadi PUBLISHED dan belum berakhir).
   * Mengirim notifikasi NEW_PROMO dan menyimpan promo ke kalender pengikut brand (origin: BRAND_REMINDER).
   */
  async notifyNewPromo(promo: { id: number; title: string; headline: string; endsAt: Date; brand: { id: number; name: string } }) {
    if (promo.endsAt <= new Date()) return;
    const followers = await notificationRepository.findBrandFollowerIds(promo.brand.id);
    if (!followers.length) return;

    const userIds = followers.map((f) => f.userId);
    const dedupeKey = `NEW_PROMO:${promo.id}`;
    await Promise.all([
      notificationRepository.createManyNotifications(
        userIds.map((userId) => ({
          userId,
          promoId: promo.id,
          type: "NEW_PROMO",
          dedupeKey,
          title: `Promo baru dari ${promo.brand.name}`,
          body: `${promo.title} — ${promo.headline}`,
        })),
      ),
      notificationRepository.autoSaveForFollowers(userIds, promo.id),
    ]);
  },
};
