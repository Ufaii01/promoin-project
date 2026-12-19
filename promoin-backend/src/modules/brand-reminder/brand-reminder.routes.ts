import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { brandReminderController } from "./brand-reminder.controller";

export const brandReminderRoutes = Router();

brandReminderRoutes.get("/me/brand-reminders", requireAuth, brandReminderController.list);
brandReminderRoutes.post("/me/brand-reminders/:brandId", requireAuth, brandReminderController.follow);
brandReminderRoutes.delete("/me/brand-reminders/:brandId", requireAuth, brandReminderController.unfollow);
