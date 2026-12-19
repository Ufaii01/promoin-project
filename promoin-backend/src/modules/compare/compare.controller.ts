import type { Request, Response } from "express";
import { z } from "zod";
import { compareService } from "./compare.service";

const compareBody = z.object({
  promoIds: z
    .array(z.coerce.number().int().positive())
    .min(2, "Pilih minimal 2 promo untuk dibandingkan")
    .max(4, "Maksimal 4 promo yang dapat dibandingkan")
    .refine((ids) => new Set(ids).size === ids.length, "Daftar promo tidak boleh duplikat"),
  people: z.coerce.number().int().min(1, "Jumlah orang minimal 1").max(50, "Jumlah orang maksimal 50").default(1),
});

export const compareController = {
  async compare(req: Request, res: Response) {
    const body = compareBody.parse(req.body);
    const data = await compareService.compare(body.promoIds, body.people);
    res.json({ data });
  },
};
