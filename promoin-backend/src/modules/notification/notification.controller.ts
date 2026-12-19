import type { Request, Response } from "express";
import { z } from "zod";
import { currentUser } from "../../common/utils/current-user";
import { pageQuerySchema, parseId } from "../../common/utils/request";
import { notificationService } from "./notification.service";

const listQuery = pageQuerySchema.extend({
  filter: z.enum(["all", "unread", "ending", "new", "report"]).default("all"),
});

export const notificationController = {
  async list(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    const q = listQuery.parse(req.query);
    res.json(await notificationService.list(userId, q.filter, q));
  },

  async unreadCount(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    res.json({ data: await notificationService.unreadCount(userId) });
  },

  async markRead(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    const id = parseId(req.params);
    res.json({ data: await notificationService.markRead(userId, id) });
  },

  async markAllRead(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    res.json({ data: await notificationService.markAllRead(userId) });
  },
};
