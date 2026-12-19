import { calculatePromoPrice } from "../../common/domain/pricing";
import { notFound } from "../../common/errors/http-error";
import { compareRepository } from "./compare.repository";

export const compareService = {
  async compare(promoIds: number[], people: number, now = new Date()) {
    const rows = await compareRepository.findActiveByIds(promoIds, now);
    const byId = new Map(rows.map((r) => [r.id, r]));

    if (byId.size !== promoIds.length) {
      throw notFound("Satu atau lebih promo tidak ditemukan atau sudah berakhir");
    }

    const calculated = promoIds.map((id) => {
      const row = byId.get(id)!;
      const { paymentMethods, ...rest } = row;
      const calculation = calculatePromoPrice(row, people);
      return {
        promo: {
          ...rest,
          paymentMethods: paymentMethods.map((p) => p.paymentMethod),
        },
        calculation,
      };
    });

    const applicableTotals = calculated
      .filter((c) => c.calculation.applicable && c.calculation.finalTotal != null)
      .map((c) => c.calculation.finalTotal!);
    const minTotal = applicableTotals.length ? Math.min(...applicableTotals) : null;

    const items = calculated.map((c) => ({
      ...c,
      isCheapest: minTotal != null && c.calculation.applicable && c.calculation.finalTotal === minTotal,
    }));

    return {
      people,
      cheapestPromoIds: items.filter((i) => i.isCheapest).map((i) => i.promo.id),
      items,
    };
  },
};
