import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api } from "./helpers";

const idOf = async (title: string) => (await prisma.promo.findFirstOrThrow({ where: { title } })).id;

describe("GET /promos/:id", () => {
  let ayceId: number;
  beforeAll(async () => {
    ayceId = await idOf("AYCE Berempat Rp119 Ribu per Orang");
  });

  it("detail lengkap untuk syarat sebelum datang (US-03)", async () => {
    const res = await api().get(`/promos/${ayceId}`);
    expect(res.status).toBe(200);
    const p = res.body.data;
    expect(p).toMatchObject({
      id: ayceId,
      type: "SPECIAL_PRICE",
      minPeople: 4,
      channel: "DINE_IN",
      allBranches: false,
      sourceType: "INSTAGRAM",
      isEnded: false,
      hasStarted: true,
      brand: { slug: "bakar-nusantara", name: "Bakar Nusantara" },
    });
    expect(p.validDays).toEqual(["MON", "TUE", "WED", "THU", "FRI"]);
    expect(p.terms.length).toBeGreaterThan(0);
    expect(p.exclusions.length).toBeGreaterThan(0);
    expect(p.sourceUrl).toMatch(/^https:\/\//);
    expect(p.paymentMethods.map((m: { slug: string }) => m.slug).sort()).toEqual(["debit-bca", "kredit-bca"]);
    expect(p).not.toHaveProperty("status");
  });

  it("allBranches=false → hanya cabang yang dipilih", async () => {
    const res = await api().get(`/promos/${ayceId}`);
    expect(res.body.data.branches).toHaveLength(1);
    expect(res.body.data.branches[0]).toMatchObject({ name: "Bakar Nusantara Senayan", latitude: expect.any(Number) });
  });

  it("allBranches=true → semua cabang brand", async () => {
    const res = await api().get(`/promos/${await idOf("Diskon 30% Kopi Susu Gula Aren")}`);
    expect(res.body.data.branches.map((b: { name: string }) => b.name).sort()).toEqual(["Kopi Senja Dago", "Kopi Senja Kemang"]);
  });

  it("promo PUBLISHED yang sudah berakhir tetap bisa dibuka, ditandai isEnded", async () => {
    const res = await api().get(`/promos/${await idOf("Harga Spesial Boba Rp10 Ribu")}`);
    expect(res.status).toBe(200);
    expect(res.body.data.isEnded).toBe(true);
  });

  it.each(["Beli 2 Kaos Gratis 1", "Promo Ulang Tahun Kopi Senja"])("promo %s (DRAFT/ARCHIVED) → 404", async (title) => {
    const res = await api().get(`/promos/${await idOf(title)}`);
    expect(res.status).toBe(404);
  });

  it("id tidak ada → 404, id bukan angka → 400", async () => {
    expect((await api().get("/promos/999999")).status).toBe(404);
    expect((await api().get("/promos/abc")).status).toBe(400);
  });
});
