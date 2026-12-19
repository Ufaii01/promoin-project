import type { Request, Response } from "express";
import { z } from "zod";
import { currentUser } from "../../common/utils/current-user";
import { pageQuerySchema, parseId } from "../../common/utils/request";
import { savedPromoService } from "./saved-promo.service";

const listQuery = pageQuerySchema.extend({ status: z.enum(["active", "ended"]).default("active") });

export const savedPromoController = {
  async list(req: Request, res: Response) {
    const { status, page, limit } = listQuery.parse(req.query);
    res.json(await savedPromoService.list(currentUser(req).id, status, { page, limit }));
  },

  async ids(req: Request, res: Response) {
    res.json({ data: await savedPromoService.ids(currentUser(req).id) });
  },

  async save(req: Request, res: Response) {
    const { created, saved } = await savedPromoService.save(currentUser(req).id, parseId(req.params, "promoId"));
    res.status(created ? 201 : 200).json({ data: { promoId: saved.promoId, origin: saved.origin, savedAt: saved.createdAt } });
  },

  async unsave(req: Request, res: Response) {
    await savedPromoService.unsave(currentUser(req).id, parseId(req.params, "promoId"));
    res.status(204).end();
  },
};
