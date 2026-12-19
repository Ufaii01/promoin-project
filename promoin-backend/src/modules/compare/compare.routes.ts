import { Router } from "express";
import { compareController } from "./compare.controller";

export const compareRoutes = Router();

compareRoutes.post("/promos/compare", compareController.compare);
