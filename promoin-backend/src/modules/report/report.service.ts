import type { NotificationType, Prisma, ReportAction, ReportCause, ReportReason, ReportStatus } from "../../generated/prisma/client";
import { badRequest, conflict, notFound } from "../../common/errors/http-error";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { env } from "../../lib/env";
import { prisma } from "../../lib/prisma";
import { emailService } from "../email/email.service";
import { reportRepository } from "./report.repository";

export interface ResolveInput {
  cause: ReportCause;
  action?: ReportAction;
  comment: string;
  includeSimilar: boolean;
  promoPatch?: {
    title?: string;
    headline?: string;
    description?: string | null;
    discountPercent?: number | null;
    normalPrice?: number | null;
    promoPrice?: number | null;
    startsAt?: Date;
    endsAt?: Date;
  };
}

async function sendImmediateNotifAndEmail(
  users: Array<{ id: number; email: string }>,
  opts: { promoId: number; reportId?: number; type: NotificationType; dedupeKey: string; title: string; body: string },
) {
  if (!users.length) return;
  const now = new Date();
  await prisma.notification.createMany({
    data: users.map((u) => ({
      userId: u.id,
      promoId: opts.promoId,
      reportId: opts.reportId ?? null,
      type: opts.type,
      dedupeKey: opts.dedupeKey,
      title: opts.title,
      body: opts.body,
      emailedAt: now,
    })),
    skipDuplicates: true,
  });

  await Promise.all(
    users.map((u) =>
      emailService.send({
        to: u.email,
        subject: opts.title,
        text: opts.body,
      }),
    ),
  );
}

export const reportService = {
  async create(userId: number, promoId: number, reason: ReportReason, detail?: string | null) {
    const promo = await reportRepository.findPromoForReport(promoId);
    if (!promo || promo.status !== "PUBLISHED") throw notFound("Promo tidak ditemukan");

    const existing = await reportRepository.findOpenByUserAndPromo(userId, promoId);
    if (existing) {
      throw conflict("Kamu sudah memiliki laporan yang sedang diproses untuk promo ini");
    }

    const report = await reportRepository.create({
      userId,
      promoId,
      reason,
      detail: detail?.trim() || null,
    });

    const adminEmail = env().ADMIN_EMAIL;
    if (adminEmail) {
      await emailService.send({
        to: adminEmail,
        subject: `[Promoin] Laporan baru: ${promo.title}`,
        text: `Promo "${promo.title}" (${promo.brand.name}) dilaporkan dengan alasan ${reason}.${detail ? `\nDetail: ${detail}` : ""}`,
      });
    }

    return report;
  },

  async listAdmin(status: ReportStatus | undefined, page: PageQuery) {
    const where: Prisma.PromoReportWhereInput = status ? { status } : {};
    const { skip, take } = toSkipTake(page);
    const [rows, total] = await Promise.all([
      reportRepository.findMany({ where, skip, take }),
      reportRepository.count(where),
    ]);
    return paginate(rows, total, page);
  },

  async getAdminDetail(id: number) {
    const data = await reportRepository.findDetailById(id);
    if (!data) throw notFound("Laporan tidak ditemukan");
    return data;
  },

  async resolve(id: number, adminId: number, input: ResolveInput) {
    const detail = await reportRepository.findDetailById(id);
    if (!detail) throw notFound("Laporan tidak ditemukan");
    const { report } = detail;
    if (report.status === "RESOLVED") throw conflict("Laporan ini sudah diselesaikan");

    let action: ReportAction = "NONE";
    if (input.cause === "SYSTEM_ERROR") {
      if (input.action !== "FIXED" && input.action !== "REMOVED") {
        throw badRequest("Untuk kesalahan sistem, pilih tindakan FIXED atau REMOVED");
      }
      action = input.action;
    }

    const now = new Date();
    const similar = input.includeSimilar ? await reportRepository.findSimilarOpenReports(report.promoId, report.id) : [];
    const targetReports = [report, ...similar];

    if (action === "FIXED" && input.promoPatch && Object.keys(input.promoPatch).length > 0) {
      const startsAt = input.promoPatch.startsAt ?? report.promo.startsAt;
      const endsAt = input.promoPatch.endsAt ?? report.promo.endsAt;
      if (endsAt <= startsAt) throw badRequest("Tanggal berakhir harus setelah tanggal mulai");
      await reportRepository.updatePromo(report.promoId, { ...input.promoPatch, checkedAt: now });
    } else if (action === "REMOVED") {
      await reportRepository.updatePromo(report.promoId, { status: "REMOVED" });
    }

    await reportRepository.resolveMany(
      targetReports.map((r) => r.id),
      {
        cause: input.cause,
        action,
        adminComment: input.comment.trim(),
        resolvedById: adminId,
        resolvedAt: now,
      },
    );

    // 1. Kirim balasan ke pelapor
    for (const r of targetReports) {
      await sendImmediateNotifAndEmail([r.user], {
        promoId: report.promoId,
        reportId: r.id,
        type: "REPORT_RESOLVED",
        dedupeKey: `REPORT_RESOLVED:${r.id}`,
        title: `Hasil laporan: ${report.promo.title}`,
        body: input.comment.trim(),
      });
    }

    // 2. Kabari penyimpan & pengikut brand jika promo diperbaiki atau dihapus
    if (action === "FIXED") {
      const savers = await reportRepository.findSavers(report.promoId);
      await sendImmediateNotifAndEmail(
        savers.map((s) => s.user),
        {
          promoId: report.promoId,
          reportId: report.id,
          type: "PROMO_UPDATED",
          dedupeKey: `PROMO_UPDATED:${report.promoId}:${report.id}`,
          title: `Promo diperbarui: ${report.promo.title}`,
          body: `Data promo "${report.promo.title}" telah diperbaiki oleh admin. ${input.comment.trim()}`,
        },
      );
    } else if (action === "REMOVED") {
      const [savers, followers] = await Promise.all([
        reportRepository.findSavers(report.promoId),
        reportRepository.findBrandFollowers(report.promo.brandId),
      ]);
      const uniqueUsers = new Map<number, { id: number; email: string }>();
      for (const s of savers) uniqueUsers.set(s.user.id, s.user);
      for (const f of followers) uniqueUsers.set(f.user.id, f.user);

      await sendImmediateNotifAndEmail([...uniqueUsers.values()], {
        promoId: report.promoId,
        reportId: report.id,
        type: "PROMO_REMOVED",
        dedupeKey: `PROMO_REMOVED:${report.promoId}`,
        title: `Promo dihapus: ${report.promo.title}`,
        body: `Promo "${report.promo.title}" telah dihapus karena tidak valid. ${input.comment.trim()}`,
      });
    }

    return reportRepository.findDetailById(id);
  },
};
