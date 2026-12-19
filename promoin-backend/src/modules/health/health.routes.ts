import { Router } from "express";
import { healthController } from "./health.controller";

export const healthRoutes = Router();

healthRoutes.get("/health", healthController.status);
healthRoutes.get("/health/db", healthController.database);
