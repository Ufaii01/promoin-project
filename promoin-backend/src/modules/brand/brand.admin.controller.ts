import type { Request, Response } from "express";
import { z } from "zod";
import { parseId } from "../../common/utils/request";
import { brandAdminService } from "./brand.admin.service";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const brandBody = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(100).regex(slugRegex, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  logoUrl: z.string().trim().url().nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  categoryId: z.coerce.number().int().positive(),
});

const brandUpdateBody = brandBody.partial().refine((d) => Object.keys(d).length > 0, "Minimal satu kolom harus diisi");

const branchBody = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(300),
  city: z.string().trim().min(1).max(100),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  openTime: z.string().regex(timeRegex, "Format jam HH:MM").nullable().optional(),
  closeTime: z.string().regex(timeRegex, "Format jam HH:MM").nullable().optional(),
});

const branchUpdateBody = branchBody.partial().refine((d) => Object.keys(d).length > 0, "Minimal satu kolom harus diisi");

export const brandAdminController = {
  async listBrands(_req: Request, res: Response) {
    res.json({ data: await brandAdminService.listBrands() });
  },

  async createBrand(req: Request, res: Response) {
    const body = brandBody.parse(req.body);
    const data = await brandAdminService.createBrand(body);
    res.status(201).json({ data });
  },

  async updateBrand(req: Request, res: Response) {
    const id = parseId(req.params);
    const body = brandUpdateBody.parse(req.body);
    res.json({ data: await brandAdminService.updateBrand(id, body) });
  },

  async createBranch(req: Request, res: Response) {
    const brandId = parseId(req.params, "brandId");
    const body = branchBody.parse(req.body);
    const data = await brandAdminService.createBranch(brandId, body);
    res.status(201).json({ data });
  },

  async updateBranch(req: Request, res: Response) {
    const id = parseId(req.params);
    const body = branchUpdateBody.parse(req.body);
    res.json({ data: await brandAdminService.updateBranch(id, body) });
  },
};
