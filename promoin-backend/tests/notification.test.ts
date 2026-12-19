import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, asAdmin, newUser } from "./helpers";

describe("Notifikasi & NEW_PROMO", () => {
  let adminHeaders: Record<string, string>;
  let categoryId: number;
  let brandId: number;

  beforeAll(async () => {
    adminHeaders = await asAdmin();
    categoryId = (await prisma.category.findFirstOrThrow()).id;
    const brandRes = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Notif Tes", slug: `brand-notif-${Date.now()}`, categoryId });
    brandId = brandRes.body.data.id;
  });

  afterAll(async () => {
    await prisma.brand.deleteMany({ where: { id: brandId } });
  });

  it("menolak tanpa login (401)", async () => {
    expect((await api().get("/me/notifications")).status).toBe(401);
    expect((await api().get("/me/notifications/unread-count")).status).toBe(401);
  });

  it("promo baru terbit mengirim NEW_PROMO dan auto-save BRAND_REMINDER ke pengikut", async () => {
    const u1 = await newUser();
    const u2 = await newUser();

    // u1 mengikuti brandId
    expect((await api().post(`/me/brand-reminders/${brandId}`).set(u1.headers)).status).toBe(201);

    // Admin buat promo DRAFT lalu terbitkan
    const startsAt = new Date(Date.now() - 3600_000).toISOString();
    const endsAt = new Date(Date.now() + 7 * 86400_000).toISOString();
    const created = await api()
      .post("/admin/promos")
      .set(adminHeaders)
      .send({
        brandId,
        categoryId,
        title: "Promo Baru Pengikut",
        headline: "Diskon 40%",
        type: "PERCENT_DISCOUNT",
        discountPercent: 40,
        startsAt,
        endsAt,
      });
    const promoId = created.body.data.id as number;

    await api().patch(`/admin/promos/${promoId}/status`).set(adminHeaders).send({ status: "PUBLISHED" });

    // Ubah ke DRAFT lalu PUBLISHED lagi → tidak boleh dobel
    await api().patch(`/admin/promos/${promoId}/status`).set(adminHeaders).send({ status: "DRAFT" });
    await api().patch(`/admin/promos/${promoId}/status`).set(adminHeaders).send({ status: "PUBLISHED" });

    // u1 punya 1 notifikasi unread & 1 saved promo BRAND_REMINDER
    const unread = await api().get("/me/notifications/unread-count").set(u1.headers);
    expect(unread.body.data.count).toBe(1);

    const list = await api().get("/me/notifications?filter=new").set(u1.headers);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    const notifId = list.body.data[0].id as number;
    expect(list.body.data[0].type).toBe("NEW_PROMO");
    expect(list.body.data[0].promoId).toBe(promoId);

    const saved = await api().get("/me/saved-promos").set(u1.headers);
    expect(saved.body.data.some((s: { id: number; origin: string }) => s.id === promoId && s.origin === "BRAND_REMINDER")).toBe(true);

    // u2 tidak boleh baca notifikasi u1 (IDOR → 404)
    expect((await api().patch(`/me/notifications/${notifId}/read`).set(u2.headers)).status).toBe(404);

    // u1 tandai dibaca
    const read = await api().patch(`/me/notifications/${notifId}/read`).set(u1.headers);
    expect(read.status).toBe(200);
    expect(read.body.data.readAt).toBeTruthy();

    expect((await api().get("/me/notifications/unread-count").set(u1.headers)).body.data.count).toBe(0);

    // read-all
    expect((await api().patch("/me/notifications/read-all").set(u1.headers)).status).toBe(200);
  });
});
