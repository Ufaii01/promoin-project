import type { Request, Response } from "express";
import { z } from "zod";
import { currentUser } from "../../common/utils/current-user";
import { parseId } from "../../common/utils/request";
import { voteService } from "./vote.service";

const voteBody = z.object({
  isStillValid: z.boolean(),
});

export const voteController = {
  async vote(req: Request, res: Response) {
    const { id: userId } = currentUser(req);
    const promoId = parseId(req.params);
    const { isStillValid } = voteBody.parse(req.body);
    res.json({ data: await voteService.vote(userId, promoId, isStillValid) });
  },
};
