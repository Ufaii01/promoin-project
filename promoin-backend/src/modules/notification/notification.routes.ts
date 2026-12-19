import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { notificationController } from "./notification.controller";

export const notificationRoutes = Router();

notificationRoutes.use("/me/notifications", requireAuth);

notificationRoutes.get("/me/notifications", notificationController.list);
notificationRoutes.get("/me/notifications/unread-count", notificationController.unreadCount);
notificationRoutes.patch("/me/notifications/read-all", notificationController.markAllRead);
notificationRoutes.patch("/me/notifications/:id/read", notificationController.markRead);
