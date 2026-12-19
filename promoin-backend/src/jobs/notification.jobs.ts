import cron from "node-cron";
import { todayWib, wibDayRange } from "../common/domain/time";
import { prisma } from "../lib/prisma";
import { emailService } from "../modules/email/email.service";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Setiap jam: notifikasi PROMO_ENDING untuk promo tersimpan yang berakhir dalam 24 jam. */
export async function runEndingSoonJob(now = new Date()) {
  const until = new Date(now.getTime() + DAY_MS);
  const saved = await prisma.savedPromo.findMany({
    where: {
      promo: {
        status: "PUBLISHED",
        endsAt: { gt: now, lte: until },
      },
    },
    select: {
      userId: true,
      promo: { select: { id: true, title: true, brand: { select: { name: true } } } },
    },
  });
  if (!saved.length) return 0;

  const res = await prisma.notification.createMany({
    data: saved.map((s) => ({
      userId: s.userId,
      promoId: s.promo.id,
      type: "PROMO_ENDING" as const,
      dedupeKey: `PROMO_ENDING:${s.promo.id}`,
      title: `Segera berakhir: ${s.promo.title}`,
      body: `Promo ${s.promo.brand.name} "${s.promo.title}" akan berakhir dalam kurang dari 24 jam.`,
    })),
    skipDuplicates: true,
  });
  return res.count;
}

/** Harian 07:00 WIB: notifikasi PROMO_STARTING untuk promo tersimpan yang mulai hari ini. */
export async function runStartingTodayJob(now = new Date()) {
  const { start, end } = wibDayRange(todayWib(now));
  const saved = await prisma.savedPromo.findMany({
    where: {
      promo: {
        status: "PUBLISHED",
        startsAt: { gte: start, lt: end },
      },
    },
    select: {
      userId: true,
      promo: { select: { id: true, title: true, brand: { select: { name: true } } } },
    },
  });
  if (!saved.length) return 0;

  const res = await prisma.notification.createMany({
    data: saved.map((s) => ({
      userId: s.userId,
      promoId: s.promo.id,
      type: "PROMO_STARTING" as const,
      dedupeKey: `PROMO_STARTING:${s.promo.id}`,
      title: `Mulai hari ini: ${s.promo.title}`,
      body: `Promo ${s.promo.brand.name} "${s.promo.title}" mulai berlaku hari ini.`,
    })),
    skipDuplicates: true,
  });
  return res.count;
}

/** Harian 00:05 WIB: notifikasi PROMO_ENDED untuk promo tersimpan yang berakhir kemarin. */
export async function runEndedYesterdayJob(now = new Date()) {
  const yesterday = todayWib(new Date(now.getTime() - DAY_MS));
  const { start, end } = wibDayRange(yesterday);
  const saved = await prisma.savedPromo.findMany({
    where: {
      promo: {
        status: "PUBLISHED",
        endsAt: { gte: start, lt: end },
      },
    },
    select: {
      userId: true,
      promo: { select: { id: true, title: true, brand: { select: { name: true } } } },
    },
  });
  if (!saved.length) return 0;

  const res = await prisma.notification.createMany({
    data: saved.map((s) => ({
      userId: s.userId,
      promoId: s.promo.id,
      type: "PROMO_ENDED" as const,
      dedupeKey: `PROMO_ENDED:${s.promo.id}`,
      title: `Promo berakhir: ${s.promo.title}`,
      body: `Promo ${s.promo.brand.name} "${s.promo.title}" telah berakhir kemarin.`,
    })),
    skipDuplicates: true,
  });
  return res.count;
}

/** Harian 19:00 WIB: kirim satu email ringkasan harian per user untuk notifikasi yang belum diemail. */
export async function runDailyDigestJob(now = new Date()) {
  const pending = await prisma.notification.findMany({
    where: { emailedAt: null },
    orderBy: [{ createdAt: "desc" }],
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  if (!pending.length) return 0;

  const byUser = new Map<number, { email: string; name: string; items: typeof pending }>();
  for (const n of pending) {
    const group = byUser.get(n.userId) ?? { email: n.user.email, name: n.user.name, items: [] };
    group.items.push(n);
    byUser.set(n.userId, group);
  }

  let emailedCount = 0;
  for (const [, group] of byUser) {
    const lines = group.items.map((i) => `- ${i.title}: ${i.body}`).join("\n");
    const sent = await emailService.send({
      to: group.email,
      subject: `[Promoin] Ringkasan ${group.items.length} notifikasi hari ini`,
      text: `Halo ${group.name},\n\nBerikut ringkasan notifikasi Promoin untukmu:\n\n${lines}\n`,
    });
    if (sent) {
      await prisma.notification.updateMany({
        where: { id: { in: group.items.map((i) => i.id) } },
        data: { emailedAt: now },
      });
      emailedCount += group.items.length;
    }
  }
  return emailedCount;
}

export function startNotificationJobs() {
  const tz = { timezone: "Asia/Jakarta" };
  cron.schedule("0 * * * *", () => void runEndingSoonJob().catch(console.error), tz);
  cron.schedule("0 7 * * *", () => void runStartingTodayJob().catch(console.error), tz);
  cron.schedule("5 0 * * *", () => void runEndedYesterdayJob().catch(console.error), tz);
  cron.schedule("0 19 * * *", () => void runDailyDigestJob().catch(console.error), tz);
}
