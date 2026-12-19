import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  runDailyDigestJob,
  runEndedYesterdayJob,
  runEndingSoonJob,
  runStartingTodayJob,
} from "../src/jobs/notification.jobs";
import { prisma } from "../src/lib/prisma";
import { emailService } from "../src/modules/email/email.service";
import { api, asAdmin, newUser } from "./helpers";

describe("Scheduled notification jobs & daily digest", () => {
  let adminHeaders: Record<string, string>;
  let categoryId: number;
  let brandId: number;

  beforeAll(async () => {
    adminHeaders = await asAdmin();
    categoryId = (await prisma.category.findFirstOrThrow()).id;
    const b = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Job Tes", slug: `brand-job-${Date.now()}`, categoryId });
    brandId = b.body.data.id;
  });

  afterAll(async () => {
    await prisma.brand.deleteMany({ where: { id: brandId } });
  });

  it("membuat PROMO_ENDING, PROMO_STARTING, PROMO_ENDED tanpa duplikat dan mengirim ringkasan harian", async () => {
    emailService.clearOutbox();
    const u = await newUser();
    const now = new Date();

    // 1. Promo berakhir 6 jam lagi
    const endingPromo = await prisma.promo.create({
      data: {
        brandId,
        categoryId,
        title: "Promo Hampir Habis",
        headline: "Segera",
        type: "PERCENT_DISCOUNT",
        status: "PUBLISHED",
        sourceType: "MANUAL",
        startsAt: new Date(now.getTime() - 86400_000),
        endsAt: new Date(now.getTime() + 6 * 3600_000),
      },
    });
    // 2. Promo mulai hari ini
    const startingPromo = await prisma.promo.create({
      data: {
        brandId,
        categoryId,
        title: "Promo Mulai Hari Ini",
        headline: "Baru",
        type: "PERCENT_DISCOUNT",
        status: "PUBLISHED",
        sourceType: "MANUAL",
        startsAt: now,
        endsAt: new Date(now.getTime() + 5 * 86400_000),
      },
    });
    // 3. Promo berakhir kemarin
    const endedPromo = await prisma.promo.create({
      data: {
        brandId,
        categoryId,
        title: "Promo Berakhir Kemarin",
        headline: "Selesai",
        type: "PERCENT_DISCOUNT",
        status: "PUBLISHED",
        sourceType: "MANUAL",
        startsAt: new Date(now.getTime() - 3 * 86400_000),
        endsAt: new Date(now.getTime() - 24 * 3600_000),
      },
    });

    await prisma.savedPromo.createMany({
      data: [
        { userId: u.id, promoId: endingPromo.id },
        { userId: u.id, promoId: startingPromo.id },
        { userId: u.id, promoId: endedPromo.id },
      ],
    });

    await runEndingSoonJob(now);
    await runEndingSoonJob(now); // jalankan 2x → tidak boleh dobel
    await runStartingTodayJob(now);
    await runEndedYesterdayJob(now);

    const notifs = await prisma.notification.findMany({ where: { userId: u.id } });
    expect(notifs.filter((n) => n.promoId === endingPromo.id && n.type === "PROMO_ENDING")).toHaveLength(1);
    expect(notifs.filter((n) => n.promoId === startingPromo.id && n.type === "PROMO_STARTING")).toHaveLength(1);
    expect(notifs.filter((n) => n.promoId === endedPromo.id && n.type === "PROMO_ENDED")).toHaveLength(1);

    // Daily digest mengirim 1 email untuk user u dan menandai emailedAt
    await runDailyDigestJob(now);
    const userEmails = emailService.getOutbox().filter((e) => e.subject.includes("Ringkasan"));
    expect(userEmails.length).toBeGreaterThanOrEqual(1);

    const remaining = await prisma.notification.count({ where: { userId: u.id, emailedAt: null } });
    expect(remaining).toBe(0);
  });
});
