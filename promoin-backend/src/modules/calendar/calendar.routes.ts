import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { calendarController } from "./calendar.controller";

export const calendarRoutes = Router();

calendarRoutes.get("/me/calendar", requireAuth, calendarController.month);
