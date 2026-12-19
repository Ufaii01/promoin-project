import type { Prisma, ReportAction, ReportCause, ReportReason, ReportStatus } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

export const reportRepository = {
  findPromoForReport(promoId: number) {
    return prisma.promo.findUnique({
      where: { id: promoId },
      select: { id: true, title: true, status: true, brand: { select: { id: true, name: true } } },
    });
  },

  findOpenByUserAndPromo(userId: number, promoId: number) {
    return prisma.promoReport.findFirst({
      where: { userId, promoId, status: "OPEN" },
    });
  },

  create(data: { userId: number; promoId: number; reason: ReportReason; detail: string | null }) {
    return prisma.promoReport.create({
      data,
      include: {
        user: { select: { id: true, name: true, email: true } },
        promo: { select: { id: true, title: true, brand: { select: { id: true, name: true } } } },
      },
    });
  },

  count(where: Prisma.PromoReportWhereInput) {
    return prisma.promoReport.count({ where });
  },

  async findMany(args: { where: Prisma.PromoReportWhereInput; skip: number; take: number }) {
    const rows = await prisma.promoReport.findMany({
      ...args,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }, { id: "desc" }],
      include: {
        user: { select: { id: true, name: true, email: true } },
        promo: { select: { id: true, title: true, status: true, brand: { select: { id: true, name: true, slug: true } } } },
      },
    });
    const promoIds = [...new Set(rows.map((r) => r.promoId))];
    const counts = promoIds.length
      ? await prisma.promoReport.groupBy({
          by: ["promoId"],
          where: { promoId: { in: promoIds } },
          _count: { _all: true },
        })
      : [];
    const countMap = new Map(counts.map((c) => [c.promoId, c._count._all]));
    return rows.map((r) => ({ ...r, promoReportCount: countMap.get(r.promoId) ?? 1 }));
  },

  async findDetailById(id: number) {
    const report = await prisma.promoReport.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        resolvedBy: { select: { id: true, name: true } },
        promo: {
          include: {
            brand: {
              select: {
                id: true,
                name: true,
                slug: true,
                _count: { select: { reminders: true } },
              },
            },
            _count: { select: { savedBy: true } },
          },
        },
      },
    });
    if (!report) return null;

    const otherReports = await prisma.promoReport.findMany({
      where: { promoId: report.promoId, id: { not: report.id } },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return { report, otherReports };
  },

  findSimilarOpenReports(promoId: number, excludeId: number) {
    return prisma.promoReport.findMany({
      where: { promoId, status: "OPEN", id: { not: excludeId } },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  },

  resolveMany(
    ids: number[],
    data: {
      cause: ReportCause;
      action: ReportAction;
      adminComment: string;
      resolvedById: number;
      resolvedAt: Date;
    },
  ) {
    return prisma.promoReport.updateMany({
      where: { id: { in: ids } },
      data: {
        status: "RESOLVED" as ReportStatus,
        cause: data.cause,
        action: data.action,
        adminComment: data.adminComment,
        resolvedById: data.resolvedById,
        resolvedAt: data.resolvedAt,
      },
    });
  },

  updatePromo(promoId: number, data: Prisma.PromoUncheckedUpdateInput) {
    return prisma.promo.update({ where: { id: promoId }, data });
  },

  findSavers(promoId: number) {
    return prisma.savedPromo.findMany({
      where: { promoId },
      select: { user: { select: { id: true, email: true, name: true } } },
    });
  },

  findBrandFollowers(brandId: number) {
    return prisma.brandReminder.findMany({
      where: { brandId },
      select: { user: { select: { id: true, email: true, name: true } } },
    });
  },
};
