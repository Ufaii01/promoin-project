import { Router } from "express";
import { requireAdmin, requireAuth } from "../../common/middlewares/auth";
import { reviewController } from "./review.controller";

export const reviewRoutes = Router();

reviewRoutes.get("/admin/review", requireAuth, requireAdmin, reviewController.list);
