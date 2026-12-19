import { Router } from "express";
import { brandController } from "./brand.controller";

export const brandRoutes = Router();

brandRoutes.get("/brands/:slug", brandController.get);
brandRoutes.get("/brands/:slug/promos", brandController.promos);
