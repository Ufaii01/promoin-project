import { prisma } from "../../lib/prisma";
import { publicPromoWhere } from "../promo/promo.service";

export const brandReminderRepository = {
  brandExists: async (brandId: number) => (await prisma.brand.count({ where: { id: brandId } })) > 0,

  find: (userId: number, brandId: number) =>
    prisma.brandReminder.findUnique({ where: { userId_brandId: { userId, brandId } } }),

  create: (userId: number, brandId: number) => prisma.brandReminder.create({ data: { userId, brandId } }),

  delete: (userId: number, brandId: number) => prisma.brandReminder.deleteMany({ where: { userId, brandId } }),

  findByUser: (userId: number, now: Date) =>
    prisma.brandReminder.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { brandId: "asc" }],
      select: {
        createdAt: true,
        brand: {
          select: {
            id: true, name: true, slug: true, logoUrl: true,
            category: { select: { name: true, slug: true } },
            _count: { select: { promos: { where: publicPromoWhere(now) } } },
          },
        },
      },
    }),
};
