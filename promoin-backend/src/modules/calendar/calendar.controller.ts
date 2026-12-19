import type { Request, Response } from "express";
import { z } from "zod";
import { currentMonthWib, isValidMonth } from "../../common/domain/time";
import { currentUser } from "../../common/utils/current-user";
import { calendarService } from "./calendar.service";

const query = z.object({
  month: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || currentMonthWib())
    .refine(isValidMonth, "month harus berformat YYYY-MM"),
});

export const calendarController = {
  async month(req: Request, res: Response) {
    const { month } = query.parse(req.query);
    res.json({ data: await calendarService.month(currentUser(req).id, month) });
  },
};
