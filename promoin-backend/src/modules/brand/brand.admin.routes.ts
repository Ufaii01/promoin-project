import { Router } from "express";
import { requireAdmin, requireAuth } from "../../common/middlewares/auth";
import { brandAdminController } from "./brand.admin.controller";

export const brandAdminRoutes = Router();

brandAdminRoutes.use("/admin/brands", requireAuth, requireAdmin);
brandAdminRoutes.use("/admin/branches", requireAuth, requireAdmin);

brandAdminRoutes.get("/admin/brands", brandAdminController.listBrands);
brandAdminRoutes.post("/admin/brands", brandAdminController.createBrand);
brandAdminRoutes.put("/admin/brands/:id", brandAdminController.updateBrand);
brandAdminRoutes.post("/admin/brands/:brandId/branches", brandAdminController.createBranch);
brandAdminRoutes.put("/admin/branches/:id", brandAdminController.updateBranch);
