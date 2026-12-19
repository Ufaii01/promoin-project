import { Router } from "express";
import { requireAuth } from "../../common/middlewares/auth";
import { voteController } from "./vote.controller";

export const voteRoutes = Router();

voteRoutes.put("/promos/:id/vote", requireAuth, voteController.vote);
