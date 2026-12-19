import { Router } from "express";
import { requireAdmin, requireAuth } from "../../common/middlewares/auth";
import { reportController } from "./report.controller";

export const reportRoutes = Router();

reportRoutes.post("/promos/:id/reports", requireAuth, reportController.create);

reportRoutes.use("/admin/reports", requireAuth, requireAdmin);
reportRoutes.get("/admin/reports", reportController.listAdmin);
reportRoutes.get("/admin/reports/:id", reportController.getAdminDetail);
reportRoutes.post("/admin/reports/:id/resolve", reportController.resolve);
