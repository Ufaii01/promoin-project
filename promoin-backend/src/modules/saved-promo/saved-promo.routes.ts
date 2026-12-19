import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { savedPromoController } from "./saved-promo.controller";

export const savedPromoRoutes = Router();

savedPromoRoutes.get("/me/saved-promos", requireAuth, savedPromoController.list);
savedPromoRoutes.get("/me/saved-promos/ids", requireAuth, savedPromoController.ids);
savedPromoRoutes.post("/me/saved-promos/:promoId", requireAuth, savedPromoController.save);
savedPromoRoutes.delete("/me/saved-promos/:promoId", requireAuth, savedPromoController.unsave);
