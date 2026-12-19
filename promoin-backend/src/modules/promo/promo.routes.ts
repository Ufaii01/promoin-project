import { Router } from "express";
import { promoController, promoDetailController } from "./promo.controller";

export const promoRoutes = Router();

promoRoutes.get("/promos", promoController.list);
promoRoutes.get("/promos/:id", promoDetailController.get);
