import type { Request, Response } from "express";
import { z } from "zod";
import { pageQuerySchema } from "../../common/utils/request";
import { brandService } from "./brand.service";

const slugParam = z.object({ slug: z.string().trim().min(1).max(120) });
const promosQuery = pageQuerySchema.extend({ status: z.enum(["active", "history"]).default("active") });

export const brandController = {
  async get(req: Request, res: Response) {
    const { slug } = slugParam.parse(req.params);
    res.json({ data: await brandService.getBySlug(slug) });
  },

  async promos(req: Request, res: Response) {
    const { slug } = slugParam.parse(req.params);
    const { status, page, limit } = promosQuery.parse(req.query);
    res.json(await brandService.listPromos(slug, status, { page, limit }));
  },
};
