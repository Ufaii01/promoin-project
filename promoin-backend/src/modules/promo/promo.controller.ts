import type { Request, Response } from "express";
import { z } from "zod";
import { isValidDate, todayWib } from "../../common/domain/time";
import { pageQuerySchema, parseId } from "../../common/utils/request";
import { getPublicPromoDetail, promoService } from "./promo.service";

const PROMO_TYPES = ["PERCENT_DISCOUNT", "BUY_X_GET_Y", "CASHBACK", "SPECIAL_PRICE"] as const;

/** "a,b" atau ?x=a&x=b → ["a", "b"] */
const csv = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) =>
    (Array.isArray(v) ? v : v ? [v] : [])
      .flatMap((s) => s.split(","))
      .map((s) => s.trim())
      .filter(Boolean),
  );

const listQuery = pageQuerySchema.extend({
  category: csv,
  paymentMethod: csv,
  type: csv.pipe(z.array(z.enum(PROMO_TYPES, { message: `type harus salah satu dari ${PROMO_TYPES.join(", ")}` }))),
  validOn: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "today" ? todayWib() : v || undefined))
    .refine((v) => v === undefined || isValidDate(v), "validOn harus tanggal YYYY-MM-DD atau 'today'"),
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
  sort: z.enum(["newest", "ending", "discount"]).default("newest"),
});

export const promoController = {
  async list(req: Request, res: Response) {
    const q = listQuery.parse(req.query);
    const result = await promoService.list({
      page: q.page,
      limit: q.limit,
      categories: q.category,
      paymentMethods: q.paymentMethod,
      types: q.type,
      validOn: q.validOn,
      q: q.q,
      sort: q.sort,
    });
    res.json(result);
  },
};

export const promoDetailController = {
  async get(req: Request, res: Response) {
    res.json({ data: await getPublicPromoDetail(parseId(req.params), req.user?.id) });
  },
};
