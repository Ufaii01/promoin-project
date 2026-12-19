import { beforeAll, describe, expect, it } from "vitest";
import { calculatePromoPrice } from "../src/common/domain/pricing";
import { prisma } from "../src/lib/prisma";
import { api } from "./helpers";

const idOf = async (title: string) => (await prisma.promo.findFirstOrThrow({ where: { title } })).id;

describe("calculatePromoPrice", () => {
  it("menghitung PERCENT_DISCOUNT untuk N orang", () => {
    const calc = calculatePromoPrice(
      {
        type: "PERCENT_DISCOUNT",
        discountPercent: 30,
        buyQuantity: null,
        freeQuantity: null,
        cashbackPercent: null,
        maxCashback: null,
        normalPrice: 50_000,
        promoPrice: null,
      },
      3,
    );
    expect(calc).toEqual({
      applicable: true,
      reason: null,
      normalTotal: 150_000,
      finalTotal: 105_000,
      pricePerPerson: 35_000,
      savingsTotal: 45_000,
      savingsPercent: 30,
    });
  });

  it("menghitung BUY_X_GET_Y dengan sisa porsi sesuai Q1", () => {
    const base = {
      type: "BUY_X_GET_Y" as const,
      discountPercent: null,
      buyQuantity: 2,
      freeQuantity: 1,
      cashbackPercent: null,
      maxCashback: null,
      normalPrice: 30_000,
      promoPrice: null,
    };
    // 5 orang untuk Beli 2 Gratis 1 → 1 grup (bayar 2, dapat 3) + sisa 2 (bayar 2) = bayar 4 porsi
    expect(calculatePromoPrice(base, 5)).toMatchObject({
      applicable: true,
      normalTotal: 150_000,
      finalTotal: 120_000,
      pricePerPerson: 24_000,
      savingsTotal: 30_000,
      savingsPercent: 20,
    });
    // 6 orang → 2 grup = bayar 4 porsi
    expect(calculatePromoPrice(base, 6).finalTotal).toBe(120_000);
  });

  it("menghitung CASHBACK dengan batas maxCashback dan minPurchase", () => {
    const base = {
      type: "CASHBACK" as const,
      discountPercent: null,
      buyQuantity: null,
      freeQuantity: null,
      cashbackPercent: 25,
      maxCashback: 30_000,
      normalPrice: 80_000,
      promoPrice: null,
      minPurchase: 100_000,
    };
    // 1 orang = 80rb < minPurchase 100rb → tidak berlaku
    expect(calculatePromoPrice(base, 1)).toMatchObject({
      applicable: false,
      reason: "Minimal belanja Rp100.000",
    });
    // 2 orang = 160rb → 25% = 40rb, kena cap 30rb → final 130rb
    expect(calculatePromoPrice(base, 2)).toMatchObject({
      applicable: true,
      normalTotal: 160_000,
      finalTotal: 130_000,
      pricePerPerson: 65_000,
      savingsTotal: 30_000,
    });
  });

  it("menghitung SPECIAL_PRICE dan menolak jika N < minPeople", () => {
    const base = {
      type: "SPECIAL_PRICE" as const,
      discountPercent: null,
      buyQuantity: null,
      freeQuantity: null,
      cashbackPercent: null,
      maxCashback: null,
      normalPrice: 160_000,
      promoPrice: 119_000,
      minPeople: 4,
    };
    expect(calculatePromoPrice(base, 2)).toMatchObject({
      applicable: false,
      reason: "Minimal 4 orang",
    });
    expect(calculatePromoPrice(base, 4)).toMatchObject({
      applicable: true,
      normalTotal: 640_000,
      finalTotal: 476_000,
      pricePerPerson: 119_000,
      savingsTotal: 164_000,
    });
  });
});

describe("POST /promos/compare", () => {
  let kopiId: number;
  let ayceId: number;
  let endedId: number;
  let draftId: number;

  beforeAll(async () => {
    kopiId = await idOf("Diskon 30% Kopi Susu Gula Aren");
    ayceId = await idOf("AYCE Berempat Rp119 Ribu per Orang");
    endedId = await idOf("Harga Spesial Boba Rp10 Ribu");
    draftId = await idOf("Beli 2 Kaos Gratis 1");
  });

  it("membandingkan 2 promo untuk 4 orang dan menandai paling hemat (US-04)", async () => {
    const res = await api().post("/promos/compare").send({ promoIds: [kopiId, ayceId], people: 4 });
    expect(res.status).toBe(200);
    expect(res.body.data.people).toBe(4);
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.items[0].promo.id).toBe(kopiId);
    expect(res.body.data.items[0].isCheapest).toBe(true);
    expect(res.body.data.items[1].isCheapest).toBe(false);
    expect(res.body.data.cheapestPromoIds).toEqual([kopiId]);
  });

  it("menolak kurang dari 2 promo, lebih dari 4, atau duplikat → 400", async () => {
    expect((await api().post("/promos/compare").send({ promoIds: [kopiId], people: 2 })).status).toBe(400);
    expect((await api().post("/promos/compare").send({ promoIds: [kopiId, kopiId], people: 2 })).status).toBe(400);
    expect((await api().post("/promos/compare").send({ promoIds: [1, 2, 3, 4, 5], people: 2 })).status).toBe(400);
  });

  it("promo berakhir, DRAFT, atau tidak ada → 404", async () => {
    expect((await api().post("/promos/compare").send({ promoIds: [kopiId, endedId], people: 2 })).status).toBe(404);
    expect((await api().post("/promos/compare").send({ promoIds: [kopiId, draftId], people: 2 })).status).toBe(404);
    expect((await api().post("/promos/compare").send({ promoIds: [kopiId, 999999], people: 2 })).status).toBe(404);
  });
});
