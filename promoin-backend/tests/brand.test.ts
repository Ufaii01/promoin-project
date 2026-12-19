import { describe, expect, it } from "vitest";
import { api } from "./helpers";

describe("GET /brands/:slug", () => {
  it("profil, cabang, tautan sumber, dan jumlah promo", async () => {
    const res = await api().get("/brands/teh-taman");
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      name: "Teh Taman",
      slug: "teh-taman",
      category: { slug: "minuman" },
      activePromoCount: 1,
      historyPromoCount: 1,
      links: [{ type: "INSTAGRAM", url: "https://www.instagram.com/tehtaman/" }],
    });
    expect(res.body.data.branches).toHaveLength(2);
    expect(typeof res.body.data.branches[0].latitude).toBe("number");
  });

  it("promo ARCHIVED tidak dihitung sebagai riwayat, DRAFT tidak dihitung aktif", async () => {
    const kopi = await api().get("/brands/kopi-senja");
    expect(kopi.body.data).toMatchObject({ activePromoCount: 2, historyPromoCount: 0 });
    const lini = await api().get("/brands/lini-kain");
    expect(lini.body.data).toMatchObject({ activePromoCount: 1, historyPromoCount: 0 });
  });

  it("brand tidak ada → 404", async () => {
    const res = await api().get("/brands/tidak-ada");
    expect(res.status).toBe(404);
  });
});

describe("GET /brands/:slug/promos", () => {
  it("status=active (bawaan): promo aktif urut paling cepat berakhir", async () => {
    const res = await api().get("/brands/kopi-senja/promos");
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(2);
    const ends = res.body.data.map((p: { endsAt: string }) => Date.parse(p.endsAt));
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
    for (const p of res.body.data) expect(p.brand.slug).toBe("kopi-senja");
  });

  it("status=history: promo PUBLISHED yang sudah berakhir", async () => {
    const res = await api().get("/brands/teh-taman/promos").query({ status: "history" });
    expect(res.body.data.map((p: { title: string }) => p.title)).toEqual(["Harga Spesial Boba Rp10 Ribu"]);
  });

  it("status tidak valid → 400, brand tidak ada → 404", async () => {
    expect((await api().get("/brands/teh-taman/promos").query({ status: "all" })).status).toBe(400);
    expect((await api().get("/brands/tidak-ada/promos")).status).toBe(404);
  });
});
