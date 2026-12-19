import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, asAdmin, asUser } from "./helpers";

describe("GET /admin/review", () => {
  let adminHeaders: Record<string, string>;
  let userHeaders: Record<string, string>;
  let brandId: number;
  let categoryId: number;

  beforeAll(async () => {
    adminHeaders = await asAdmin();
    userHeaders = await asUser();
    categoryId = (await prisma.category.findFirstOrThrow()).id;
    const b = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Review Tes", slug: `brand-review-${Date.now()}`, categoryId });
    brandId = b.body.data.id;
  });

  afterAll(async () => {
    await prisma.brand.deleteMany({ where: { id: brandId } });
  });

  it("menolak user biasa (403) dan menampilkan antrean DRAFT berkeyakinan < 80% (US-09)", async () => {
    expect((await api().get("/admin/review").set(userHeaders)).status).toBe(403);

    const promo = await prisma.promo.create({
      data: {
        brandId,
        categoryId,
        title: "Promo Ragu AI",
        headline: "Diskon ?",
        type: "PERCENT_DISCOUNT",
        status: "DRAFT",
        aiConfidence: 65,
        aiIssues: ["discountPercent", "endsAt"],
        sourceType: "INSTAGRAM",
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 7 * 86400_000),
      },
    });

    const res = await api().get("/admin/review").set(adminHeaders);
    expect(res.status).toBe(200);
    const found = res.body.data.find((p: { id: number }) => p.id === promo.id);
    expect(found).toMatchObject({ id: promo.id, aiConfidence: 65, aiIssues: ["discountPercent", "endsAt"] });

    // Setelah diterbitkan, hilang dari antrean Tinjauan AI
    await api().patch(`/admin/promos/${promo.id}/status`).set(adminHeaders).send({ status: "PUBLISHED" });
    const after = await api().get("/admin/review").set(adminHeaders);
    expect(after.body.data.some((p: { id: number }) => p.id === promo.id)).toBe(false);
  });
});
