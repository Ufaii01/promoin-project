import { describe, expect, it } from "vitest";
import { todayWib, wibDayRange } from "../src/common/domain/time";
import { api } from "./helpers";

/** Tanggal WIB terdekat (mulai besok) yang jatuh pada hari tertentu. */
function nextWeekday(code: string): string {
  for (let i = 1; i <= 7; i++) {
    const date = todayWib(new Date(Date.now() + i * 86400000));
    if (wibDayRange(date).weekday === code) return date;
  }
  throw new Error("unreachable");
}

describe("GET /categories & /payment-methods", () => {
  it("kategori urut sesuai sortOrder", async () => {
    const res = await api().get("/categories");
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { slug: string }) => c.slug)).toEqual(["makanan", "minuman", "pakaian", "aksesoris", "furniture"]);
  });

  it("metode bayar lengkap dengan type", async () => {
    const res = await api().get("/payment-methods");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(10);
    expect(res.body.data[0]).toEqual({ id: expect.any(Number), name: expect.any(String), slug: expect.any(String), type: expect.any(String) });
  });
});

describe("GET /promos", () => {
  it("hanya promo PUBLISHED yang belum berakhir, dengan meta halaman", async () => {
    const res = await api().get("/promos");
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({ page: 1, limit: 20, total: 10, totalPages: 1 });
    const titles = res.body.data.map((p: { title: string }) => p.title);
    expect(titles).not.toContain("Beli 2 Kaos Gratis 1"); // DRAFT
    expect(titles).not.toContain("Promo Ulang Tahun Kopi Senja"); // ARCHIVED
    expect(titles).not.toContain("Harga Spesial Boba Rp10 Ribu"); // sudah berakhir
    for (const p of res.body.data) expect(new Date(p.endsAt).getTime()).toBeGreaterThan(Date.now());
  });

  it("kartu berisi brand, kategori, metode bayar, dan persen hemat", async () => {
    const res = await api().get("/promos").query({ q: "Gula Aren" });
    const card = res.body.data[0];
    expect(card.brand).toMatchObject({ name: "Kopi Senja", slug: "kopi-senja" });
    expect(card.category).toMatchObject({ slug: "minuman" });
    expect(card.paymentMethods.map((m: { slug: string }) => m.slug)).toEqual(["gopay"]);
    expect(card.savingsPercent).toBe(30);
  });

  it("halaman: page & limit", async () => {
    const res = await api().get("/promos").query({ page: 2, limit: 3 });
    expect(res.body.meta).toEqual({ page: 2, limit: 3, total: 10, totalPages: 4 });
    expect(res.body.data).toHaveLength(3);
  });

  it("filter kategori (bisa lebih dari satu)", async () => {
    const res = await api().get("/promos").query({ category: "minuman,pakaian" });
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const p of res.body.data) expect(["minuman", "pakaian"]).toContain(p.category.slug);
  });

  it("filter metode bayar", async () => {
    const res = await api().get("/promos").query({ paymentMethod: "gopay" });
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const p of res.body.data) expect(p.paymentMethods.map((m: { slug: string }) => m.slug)).toContain("gopay");
  });

  it("filter jenis promo", async () => {
    const res = await api().get("/promos").query({ type: "CASHBACK" });
    expect(res.body.data.length).toBe(2);
    for (const p of res.body.data) expect(p.type).toBe("CASHBACK");
  });

  it("validOn=today tidak memuat promo yang belum mulai (US-01)", async () => {
    const res = await api().get("/promos").query({ validOn: "today" });
    const titles = res.body.data.map((p: { title: string }) => p.title);
    expect(titles).not.toContain("Diskon 15% Pengguna Debit Mandiri"); // mulai 3 hari lagi
    const { start, end, weekday } = wibDayRange(todayWib());
    for (const p of res.body.data) {
      expect(new Date(p.startsAt).getTime()).toBeLessThan(end.getTime());
      expect(new Date(p.endsAt).getTime()).toBeGreaterThan(start.getTime());
      expect(p.validDays).toContain(weekday);
    }
  });

  it("validOn memperhatikan hari berlaku", async () => {
    const friday = await api().get("/promos").query({ validOn: nextWeekday("FRI"), q: "Jumat" });
    expect(friday.body.data.map((p: { title: string }) => p.title)).toContain("Beli 1 Gratis 1 Hari Jumat");
    const monday = await api().get("/promos").query({ validOn: nextWeekday("MON"), q: "Jumat" });
    expect(monday.body.data).toHaveLength(0);
  });

  it("validOn + paymentMethod sekaligus (US-01)", async () => {
    const res = await api().get("/promos").query({ validOn: "today", paymentMethod: "gopay" });
    for (const p of res.body.data) expect(p.paymentMethods.map((m: { slug: string }) => m.slug)).toContain("gopay");
  });

  it("cari kata kunci di judul atau nama brand", async () => {
    const res = await api().get("/promos").query({ q: "ramen kumo" });
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const p of res.body.data) expect(p.brand.name).toBe("Ramen Kumo");
  });

  it("sort=ending: yang paling cepat berakhir duluan", async () => {
    const res = await api().get("/promos").query({ sort: "ending" });
    const ends = res.body.data.map((p: { endsAt: string }) => new Date(p.endsAt).getTime());
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
  });

  it("sort=discount: persen hemat terbesar duluan", async () => {
    const res = await api().get("/promos").query({ sort: "discount" });
    const values = res.body.data.map((p: { savingsPercent: number | null }) => p.savingsPercent ?? -1);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    expect(res.body.meta.total).toBe(10);
  });

  it.each([
    [{ type: "AYCE" }],
    [{ validOn: "2026-02-31" }],
    [{ limit: 100 }],
    [{ sort: "random" }],
    [{ page: 0 }],
  ])("query tidak valid %o → 400", async (query) => {
    const res = await api().get("/promos").query(query);
    expect(res.status).toBe(400);
    expect(res.body.details.length).toBeGreaterThan(0);
  });
});
