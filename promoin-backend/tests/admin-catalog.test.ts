import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, asAdmin, asUser } from "./helpers";

describe("Admin brand, cabang, & promo", () => {
  let adminHeaders: Record<string, string>;
  let userHeaders: Record<string, string>;
  let categoryId: number;
  let paymentId: number;
  const createdBrandIds: number[] = [];

  beforeAll(async () => {
    adminHeaders = await asAdmin();
    userHeaders = await asUser();
    categoryId = (await prisma.category.findFirstOrThrow()).id;
    paymentId = (await prisma.paymentMethod.findFirstOrThrow()).id;
  });

  afterAll(async () => {
    if (createdBrandIds.length) {
      await prisma.brand.deleteMany({ where: { id: { in: createdBrandIds } } });
    }
  });

  it("menolak tanpa login (401) dan user biasa (403)", async () => {
    expect((await api().get("/admin/promos")).status).toBe(401);
    expect((await api().get("/admin/promos").set(userHeaders)).status).toBe(403);
    expect((await api().post("/admin/brands").set(userHeaders).send({})).status).toBe(403);
  });

  it("CRUD brand dan cabang", async () => {
    const slug = `brand-tes-${Date.now()}`;
    const createBrand = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Tes", slug, categoryId, tags: ["kopi"] });
    expect(createBrand.status).toBe(201);
    const brandId = createBrand.body.data.id as number;
    createdBrandIds.push(brandId);

    // Duplikat slug → 409
    const dup = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Lain", slug, categoryId });
    expect(dup.status).toBe(409);

    // Update brand
    const updBrand = await api()
      .put(`/admin/brands/${brandId}`)
      .set(adminHeaders)
      .send({ name: "Brand Tes Baru" });
    expect(updBrand.status).toBe(200);
    expect(updBrand.body.data.name).toBe("Brand Tes Baru");

    // Tambah cabang
    const createBranch = await api()
      .post(`/admin/brands/${brandId}/branches`)
      .set(adminHeaders)
      .send({ name: "Cabang Utama", address: "Jl. Sudirman 1", city: "Jakarta", openTime: "09:00", closeTime: "21:00" });
    expect(createBranch.status).toBe(201);
    const branchId = createBranch.body.data.id as number;

    // Update cabang
    const updBranch = await api()
      .put(`/admin/branches/${branchId}`)
      .set(adminHeaders)
      .send({ city: "Bandung" });
    expect(updBranch.status).toBe(200);
    expect(updBranch.body.data.city).toBe("Bandung");

    // List admin brands
    const listBrands = await api().get("/admin/brands").set(adminHeaders);
    expect(listBrands.status).toBe(200);
    expect(listBrands.body.data.some((b: { id: number }) => b.id === brandId)).toBe(true);
  });

  it("CRUD promo, relasi metode bayar & cabang, dan ubah status", async () => {
    const brandRes = await api()
      .post("/admin/brands")
      .set(adminHeaders)
      .send({ name: "Brand Promo Tes", slug: `brand-promo-tes-${Date.now()}`, categoryId });
    const brandId = brandRes.body.data.id as number;
    createdBrandIds.push(brandId);
    const branchRes = await api()
      .post(`/admin/brands/${brandId}/branches`)
      .set(adminHeaders)
      .send({ name: "Cabang Promo Tes", address: "Jl. Tes 1", city: "Jakarta" });
    const branchId = branchRes.body.data.id as number;
    const startsAt = new Date(Date.now() - 3600_000).toISOString();
    const endsAt = new Date(Date.now() + 7 * 86400_000).toISOString();

    // Tanggal terbalik → 400
    const badDate = await api()
      .post("/admin/promos")
      .set(adminHeaders)
      .send({
        brandId,
        categoryId,
        title: "Salah tanggal",
        headline: "Salah",
        type: "PERCENT_DISCOUNT",
        discountPercent: 20,
        startsAt: endsAt,
        endsAt: startsAt,
      });
    expect(badDate.status).toBe(400);

    // Buat promo DRAFT dengan cabang & metode bayar
    const created = await api()
      .post("/admin/promos")
      .set(adminHeaders)
      .send({
        brandId,
        categoryId,
        title: "Promo Admin Tes",
        headline: "Diskon 25%",
        type: "PERCENT_DISCOUNT",
        discountPercent: 25,
        normalPrice: 40_000,
        startsAt,
        endsAt,
        allBranches: false,
        branchIds: [branchId],
        paymentMethodIds: [paymentId],
      });
    expect(created.status).toBe(201);
    const promoId = created.body.data.id as number;
    expect(created.body.data.status).toBe("DRAFT");
    expect(created.body.data.branches).toHaveLength(1);
    expect(created.body.data.paymentMethods).toHaveLength(1);

    // DRAFT tidak tampil di publik
    expect((await api().get(`/promos/${promoId}`)).status).toBe(404);

    // Ubah status → PUBLISHED
    const pub = await api()
      .patch(`/admin/promos/${promoId}/status`)
      .set(adminHeaders)
      .send({ status: "PUBLISHED" });
    expect(pub.status).toBe(200);
    expect(pub.body.data.status).toBe("PUBLISHED");
    expect((await api().get(`/promos/${promoId}`)).status).toBe(200);

    // Update promo
    const upd = await api()
      .put(`/admin/promos/${promoId}`)
      .set(adminHeaders)
      .send({ title: "Promo Admin Diedit", allBranches: true });
    expect(upd.status).toBe(200);
    expect(upd.body.data.title).toBe("Promo Admin Diedit");
    expect(upd.body.data.allBranches).toBe(true);

    // List admin promos
    const list = await api().get("/admin/promos?q=Diedit").set(adminHeaders);
    expect(list.status).toBe(200);
    expect(list.body.data.some((p: { id: number }) => p.id === promoId)).toBe(true);

    // Hapus promo
    expect((await api().delete(`/admin/promos/${promoId}`).set(adminHeaders)).status).toBe(204);
    expect((await api().delete(`/admin/promos/${promoId}`).set(adminHeaders)).status).toBe(404);
  });
});
