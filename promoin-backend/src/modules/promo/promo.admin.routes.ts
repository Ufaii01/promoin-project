import { Router } from "express";
import { requireAdmin, requireAuth } from "../../common/middlewares/auth";
import { promoAdminController } from "./promo.admin.controller";

export const promoAdminRoutes = Router();

promoAdminRoutes.use("/admin/promos", requireAuth, requireAdmin);

promoAdminRoutes.get("/admin/promos", promoAdminController.list);
promoAdminRoutes.post("/admin/promos", promoAdminController.create);
promoAdminRoutes.put("/admin/promos/:id", promoAdminController.update);
promoAdminRoutes.delete("/admin/promos/:id", promoAdminController.remove);
promoAdminRoutes.patch("/admin/promos/:id/status", promoAdminController.updateStatus);
