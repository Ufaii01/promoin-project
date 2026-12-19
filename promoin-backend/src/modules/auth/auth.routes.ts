import { Router } from "express";
import { authRateLimit } from "../../common/middlewares/rate-limit";
import { authController } from "./auth.controller";

export const authRoutes = Router();

authRoutes.post("/auth/register", authRateLimit, authController.register);
authRoutes.post("/auth/login", authRateLimit, authController.login);
authRoutes.post("/auth/google", authRateLimit, authController.google);
