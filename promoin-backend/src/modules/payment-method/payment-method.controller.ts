import type { Request, Response } from "express";
import { paymentMethodService } from "./payment-method.service";

export const paymentMethodController = {
  async list(_req: Request, res: Response) {
    res.json({ data: await paymentMethodService.list() });
  },
};
