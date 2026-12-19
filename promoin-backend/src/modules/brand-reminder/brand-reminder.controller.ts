import type { Request, Response } from "express";
import { currentUser } from "../../common/utils/current-user";
import { parseId } from "../../common/utils/request";
import { brandReminderService } from "./brand-reminder.service";

export const brandReminderController = {
  async list(req: Request, res: Response) {
    res.json({ data: await brandReminderService.list(currentUser(req).id) });
  },

  async follow(req: Request, res: Response) {
    const { created, reminder } = await brandReminderService.follow(currentUser(req).id, parseId(req.params, "brandId"));
    res.status(created ? 201 : 200).json({ data: { brandId: reminder.brandId, followedAt: reminder.createdAt } });
  },

  async unfollow(req: Request, res: Response) {
    await brandReminderService.unfollow(currentUser(req).id, parseId(req.params, "brandId"));
    res.status(204).end();
  },
};
