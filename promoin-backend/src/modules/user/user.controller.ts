import type { Request, Response } from "express";
import { currentUser } from "../../common/utils/current-user";
import { userService } from "./user.service";

export const userController = {
  async me(req: Request, res: Response) {
    res.json({ data: await userService.me(currentUser(req).id) });
  },
};
