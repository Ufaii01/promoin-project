import type { Request, Response } from "express";
import { categoryService } from "./category.service";

export const categoryController = {
  async list(_req: Request, res: Response) {
    res.json({ data: await categoryService.list() });
  },
};
