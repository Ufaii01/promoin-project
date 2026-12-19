import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { userController } from "./user.controller";

export const userRoutes = Router();

userRoutes.get("/me", requireAuth, userController.me);
