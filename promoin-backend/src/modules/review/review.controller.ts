import type { Request, Response } from "express";
import { pageQuerySchema } from "../../common/utils/request";
import { reviewService } from "./review.service";

export const reviewController = {
  async list(req: Request, res: Response) {
    const q = pageQuerySchema.parse(req.query);
    res.json(await reviewService.list(q));
  },
};
