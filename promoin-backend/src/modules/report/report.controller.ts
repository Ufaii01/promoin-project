import type { Request, Response } from "express";
import { z } from "zod";
import { currentUser } from "../../common/utils/current-user";
import { pageQuerySchema, parseId } from "../../common/utils/request";
import { reportService } from "./report.service";

const REASONS = ["NOT_MATCHING", "EXPIRED", "CANNOT_USE", "WRONG_INFO", "OTHER"] as const;
const STATUSES = ["OPEN", "RESOLVED"] as const;
const CAUSES = ["SYSTEM_ERROR", "NOT_SYSTEM_ERROR"] as const;
const ACTIONS = ["FIXED", "REMOVED", "NONE"] as const;

const createBody = z.object({
  reason: z.enum(REASONS),
  detail: z.string().trim().max(1000).nullable().optional(),
});

const listQuery = pageQuerySchema.extend({
  status: z.enum(STATUSES).optional(),
});

const resolveBody = z.object({
  cause: z.enum(CAUSES),
  action: z.enum(ACTIONS).optional(),
  comment: z.string().trim().min(1, "Komentar untuk pelapor wajib diisi").max(1000),
  includeSimilar: z.boolean().default(false),
  promoPatch: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      headline: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(2000).nullable().optional(),
      discountPercent: z.number().int().min(1).max(100).nullable().optional(),
      normalPrice: z.number().int().min(0).nullable().optional(),
      promoPrice: z.number().int().min(0).nullable().optional(),
      startsAt: z.coerce.date().optional(),
      endsAt: z.coerce.date().optional(),
    })
    .optional(),
});

export const reportController = {
  async create(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    const promoId = parseId(req.params);
    const body = createBody.parse(req.body);
    const data = await reportService.create(userId, promoId, body.reason, body.detail);
    res.status(201).json({ data });
  },

  async listAdmin(req: Request, res: Response) {
    const q = listQuery.parse(req.query);
    res.json(await reportService.listAdmin(q.status, q));
  },

  async getAdminDetail(req: Request, res: Response) {
    const id = parseId(req.params);
    res.json({ data: await reportService.getAdminDetail(id) });
  },

  async resolve(req: Request, res: Response) {
    const { id: adminId } = currentUser(req);
    const id = parseId(req.params);
    const body = resolveBody.parse(req.body);
    res.json({ data: await reportService.resolve(id, adminId, body) });
  },
};
