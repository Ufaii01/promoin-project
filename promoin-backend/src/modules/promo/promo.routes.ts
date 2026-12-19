import { Router } from "express";
import { optionalAuth } from "../../common/middlewares/auth";
import { promoController, promoDetailController } from "./promo.controller";

export const promoRoutes = Router();

promoRoutes.get("/promos", promoController.list);
promoRoutes.get("/promos/:id", optionalAuth, promoDetailController.get);
