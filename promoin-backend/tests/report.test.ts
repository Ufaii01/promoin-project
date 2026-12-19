import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { emailService } from "../src/modules/email/email.service";
import { api, asAdmin, newUser } from "./helpers";

describe("Laporan promo & resolusi admin", () => {
  let adminHeaders: Record<string, string>;
  let categoryId: number;
  let brandId: number;

  beforeAll(async () => {
    adminHeaders = await asAdmin();
    categoryId = (await prisma.category.findFirstOrThrow()).id;
    const brandRes = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Report Tes", slug: `brand-report-${Date.now()}`, categoryId });
    brandId = brandRes.body.data.id;
  });

  afterAll(async () => {
    await prisma.brand.deleteMany({ where: { id: brandId } });
  });

  async function createPublishedPromo(title: string) {
    const res = await api()
      .post("/admin/promos")
      .set(adminHeaders)
      .send({
        brandId,
        categoryId,
        title,
        headline: "Headline",
        type: "PERCENT_DISCOUNT",
        discountPercent: 20,
        status: "PUBLISHED",
        startsAt: new Date(Date.now() - 3600_000).toISOString(),
        endsAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
      });
    return res.body.data.id as number;
  }

  it("pelaporan oleh user: maksimal 1 OPEN per user per promo, admin resolve FIXED mengabari pelapor & penyimpan", async () => {
    emailService.clearOutbox();
    const reporter = await newUser();
    const saver = await newUser();
    const promoId = await createPublishedPromo("Promo Dilaporkan Fixed");

    // saver menyimpan promo
    expect((await api().post(`/me/saved-promos/${promoId}`).set(saver.headers)).status).toBe(201);

    // reporter melapor
    const rep = await api()
      .post(`/promos/${promoId}/reports`)
      .set(reporter.headers)
      .send({ reason: "WRONG_INFO", detail: "Diskon di toko 15%, bukan 20%" });
    expect(rep.status).toBe(201);
    const reportId = rep.body.data.id as number;

    // Laporan kedua saat masih OPEN → 409
    const dup = await api()
      .post(`/promos/${promoId}/reports`)
      .set(reporter.headers)
      .send({ reason: "OTHER" });
    expect(dup.status).toBe(409);

    // Admin cek daftar & detail laporan
    const list = await api().get("/admin/reports?status=OPEN").set(adminHeaders);
    expect(list.status).toBe(200);
    expect(list.body.data.some((r: { id: number }) => r.id === reportId)).toBe(true);

    const detail = await api().get(`/admin/reports/${reportId}`).set(adminHeaders);
    expect(detail.status).toBe(200);
    expect(detail.body.data.report.promo._count.savedBy).toBe(1);

    // Admin resolve: SYSTEM_ERROR + FIXED + promoPatch
    const resolve = await api()
      .post(`/admin/reports/${reportId}/resolve`)
      .set(adminHeaders)
      .send({
        cause: "SYSTEM_ERROR",
        action: "FIXED",
        comment: "Sudah kami perbaiki menjadi 15%.",
        promoPatch: { discountPercent: 15 },
      });
    expect(resolve.status).toBe(200);
    expect(resolve.body.data.report.status).toBe("RESOLVED");
    expect(resolve.body.data.report.promo.discountPercent).toBe(15);

    // Pelapor dapat REPORT_RESOLVED, penyimpan dapat PROMO_UPDATED
    const repNotifs = await api().get("/me/notifications?filter=report").set(reporter.headers);
    expect(repNotifs.body.data.some((n: { type: string }) => n.type === "REPORT_RESOLVED")).toBe(true);

    const saverNotifs = await api().get("/me/notifications?filter=report").set(saver.headers);
    expect(saverNotifs.body.data.some((n: { type: string }) => n.type === "PROMO_UPDATED")).toBe(true);
    expect(emailService.getOutbox().length).toBeGreaterThanOrEqual(2);
  });

  it("admin resolve REMOVED mengubah status promo jadi REMOVED dan mengabari penyimpan & pengikut brand", async () => {
    const reporter = await newUser();
    const follower = await newUser();
    expect((await api().post(`/me/brand-reminders/${brandId}`).set(follower.headers)).status).toBe(201);

    const promoId = await createPublishedPromo("Promo Dilaporkan Removed");
    const rep = await api()
      .post(`/promos/${promoId}/reports`)
      .set(reporter.headers)
      .send({ reason: "EXPIRED" });
    const reportId = rep.body.data.id as number;

    const resolve = await api()
      .post(`/admin/reports/${reportId}/resolve`)
      .set(adminHeaders)
      .send({
        cause: "SYSTEM_ERROR",
        action: "REMOVED",
        comment: "Promo sudah tidak berlaku di semua cabang.",
      });
    expect(resolve.status).toBe(200);

    // Promo jadi REMOVED → 404 di publik
    expect((await api().get(`/promos/${promoId}`)).status).toBe(404);

    // Pengikut brand mendapat PROMO_REMOVED
    const fNotifs = await api().get("/me/notifications?filter=report").set(follower.headers);
    expect(fNotifs.body.data.some((n: { type: string; promoId: number }) => n.type === "PROMO_REMOVED" && n.promoId === promoId)).toBe(true);
  });
});
