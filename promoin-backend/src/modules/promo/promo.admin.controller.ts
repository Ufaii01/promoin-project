import type { Request, Response } from "express";
import { z } from "zod";
import { pageQuerySchema, parseId } from "../../common/utils/request";
import { promoAdminService } from "./promo.admin.service";

const PROMO_TYPES = ["PERCENT_DISCOUNT", "BUY_X_GET_Y", "CASHBACK", "SPECIAL_PRICE"] as const;
const PROMO_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED", "REMOVED"] as const;
const CHANNELS = ["ALL", "DINE_IN", "TAKE_AWAY", "DELIVERY", "ONLINE"] as const;
const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
const SOURCE_TYPES = ["INSTAGRAM", "WEBSITE", "BANK_EWALLET", "MANUAL"] as const;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const listQuery = pageQuerySchema.extend({
  status: z.enum(PROMO_STATUSES).optional(),
  brandId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(100).optional().transform((v) => v || undefined),
});

const promoBody = z.object({
  brandId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  headline: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  imageUrl: z.string().trim().url().nullable().optional(),
  type: z.enum(PROMO_TYPES),
  status: z.enum(PROMO_STATUSES).optional(),
  discountPercent: z.number().int().min(1).max(100).nullable().optional(),
  buyQuantity: z.number().int().min(1).max(100).nullable().optional(),
  freeQuantity: z.number().int().min(1).max(100).nullable().optional(),
  cashbackPercent: z.number().int().min(1).max(100).nullable().optional(),
  maxCashback: z.number().int().min(0).nullable().optional(),
  normalPrice: z.number().int().min(0).nullable().optional(),
  promoPrice: z.number().int().min(0).nullable().optional(),
  minPurchase: z.number().int().min(0).nullable().optional(),
  minPeople: z.number().int().min(1).max(100).nullable().optional(),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  validDays: z.array(z.enum(WEEKDAYS)).optional(),
  dailyStartTime: z.string().regex(timeRegex, "Format jam HH:MM").nullable().optional(),
  dailyEndTime: z.string().regex(timeRegex, "Format jam HH:MM").nullable().optional(),
  channel: z.enum(CHANNELS).optional(),
  allBranches: z.boolean().optional(),
  terms: z.array(z.string().trim().min(1).max(300)).optional(),
  exclusions: z.array(z.string().trim().min(1).max(300)).optional(),
  sourceType: z.enum(SOURCE_TYPES).optional(),
  sourceUrl: z.string().trim().url().nullable().optional(),
  sourcePostedAt: z.coerce.date().nullable().optional(),
  paymentMethodIds: z.array(z.coerce.number().int().positive()).optional(),
  branchIds: z.array(z.coerce.number().int().positive()).optional(),
});

const promoUpdateBody = promoBody.partial().refine((d) => Object.keys(d).length > 0, "Minimal satu kolom harus diisi");

const statusBody = z.object({
  status: z.enum(PROMO_STATUSES),
});

export const promoAdminController = {
  async list(req: Request, res: Response) {
    const q = listQuery.parse(req.query);
    res.json(await promoAdminService.list(q));
  },

  async create(req: Request, res: Response) {
    const body = promoBody.parse(req.body);
    const data = await promoAdminService.create(body);
    res.status(201).json({ data });
  },

  async update(req: Request, res: Response) {
    const id = parseId(req.params);
    const body = promoUpdateBody.parse(req.body);
    res.json({ data: await promoAdminService.update(id, body) });
  },

  async updateStatus(req: Request, res: Response) {
    const id = parseId(req.params);
    const { status } = statusBody.parse(req.body);
    res.json({ data: await promoAdminService.updateStatus(id, status) });
  },

  async remove(req: Request, res: Response) {
    const id = parseId(req.params);
    await promoAdminService.remove(id);
    res.status(204).end();
  },
};
