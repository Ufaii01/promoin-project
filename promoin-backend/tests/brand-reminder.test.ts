import { describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, newUser } from "./helpers";

const brandId = async (slug: string) => (await prisma.brand.findUniqueOrThrow({ where: { slug } })).id;

describe("lonceng brand (FR-15)", () => {
  it("ikuti → 201, ikuti lagi → 200 tanpa data ganda (idempotent)", async () => {
    const u = await newUser();
    const id = await brandId("kopi-senja");
    const first = await api().post(`/me/brand-reminders/${id}`).set(u.headers);
    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({ brandId: id, followedAt: expect.any(String) });
    expect((await api().post(`/me/brand-reminders/${id}`).set(u.headers)).status).toBe(200);
    expect(await prisma.brandReminder.count({ where: { userId: u.id, brandId: id } })).toBe(1);
  });

  it("dua klik bersamaan tetap satu data", async () => {
    const u = await newUser();
    const id = await brandId("ramen-kumo");
    const results = await Promise.all([1, 2, 3].map(() => api().post(`/me/brand-reminders/${id}`).set(u.headers)));
    expect(results.every((r) => r.status === 201 || r.status === 200)).toBe(true);
    expect(await prisma.brandReminder.count({ where: { userId: u.id, brandId: id } })).toBe(1);
  });

  it("daftar berisi profil singkat + jumlah promo aktif, terbaru diikuti di atas", async () => {
    const u = await newUser();
    await api().post(`/me/brand-reminders/${await brandId("kopi-senja")}`).set(u.headers);
    await api().post(`/me/brand-reminders/${await brandId("teh-taman")}`).set(u.headers);

    const res = await api().get("/me/brand-reminders").set(u.headers);
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: { slug: string }) => b.slug)).toEqual(["teh-taman", "kopi-senja"]);

    const brand = await api().get("/brands/kopi-senja");
    expect(res.body.data[1]).toMatchObject({
      slug: "kopi-senja",
      name: "Kopi Senja",
      category: { slug: "minuman" },
      activePromoCount: brand.body.data.activePromoCount,
      followedAt: expect.any(String),
    });
  });

  it("berhenti mengikuti → 204, diulang tetap 204", async () => {
    const u = await newUser();
    const id = await brandId("lini-kain");
    await api().post(`/me/brand-reminders/${id}`).set(u.headers);
    expect((await api().delete(`/me/brand-reminders/${id}`).set(u.headers)).status).toBe(204);
    expect((await api().delete(`/me/brand-reminders/${id}`).set(u.headers)).status).toBe(204);
    expect((await api().get("/me/brand-reminders").set(u.headers)).body.data).toEqual([]);
  });

  it("brand tidak ada → 404, id rusak → 400, tanpa login → 401", async () => {
    const u = await newUser();
    expect((await api().post("/me/brand-reminders/999999").set(u.headers)).status).toBe(404);
    expect((await api().delete("/me/brand-reminders/999999").set(u.headers)).status).toBe(404);
    expect((await api().post("/me/brand-reminders/abc").set(u.headers)).status).toBe(400);
    expect((await api().get("/me/brand-reminders")).status).toBe(401);
    expect((await api().post("/me/brand-reminders/1")).status).toBe(401);
    expect((await api().delete("/me/brand-reminders/1")).status).toBe(401);
  });

  it("brand yang diikuti user lain tidak terlihat dan tidak bisa dihapus (cegah IDOR)", async () => {
    const a = await newUser();
    const b = await newUser();
    const id = await brandId("kopi-senja");
    await api().post(`/me/brand-reminders/${id}`).set(a.headers);

    expect((await api().get("/me/brand-reminders").set(b.headers)).body.data).toEqual([]);
    expect((await api().delete(`/me/brand-reminders/${id}`).set(b.headers)).status).toBe(204);
    expect(await prisma.brandReminder.count({ where: { userId: a.id, brandId: id } })).toBe(1);
  });
});
