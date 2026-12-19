import type { Request, Response } from "express";
import { healthService } from "./health.service";

export const healthController = {
  status(_req: Request, res: Response) {
    res.json(healthService.status());
  },

  async database(_req: Request, res: Response) {
    const result = await healthService.database();
    res.status(result.ok ? 200 : 503).json(result.body);
  },
};
