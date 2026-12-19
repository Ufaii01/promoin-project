import type { Request, Response } from "express";
import { z } from "zod";
import { authService } from "./auth.service";

const email = z.string().trim().toLowerCase().pipe(z.email({ error: "Format email tidak valid" })).pipe(z.string().max(254));
const password = z.string().min(8, "Kata sandi minimal 8 karakter").max(72, "Kata sandi maksimal 72 karakter");

const registerBody = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  email,
  password,
});
const loginBody = z.object({ email, password: z.string().min(1, "Kata sandi wajib diisi").max(72) });
const googleBody = z.object({ idToken: z.string().min(10, "idToken wajib diisi") });

export const authController = {
  async register(req: Request, res: Response) {
    res.status(201).json({ data: await authService.register(registerBody.parse(req.body)) });
  },

  async login(req: Request, res: Response) {
    res.json({ data: await authService.login(loginBody.parse(req.body)) });
  },

  async google(req: Request, res: Response) {
    res.json({ data: await authService.google(googleBody.parse(req.body).idToken) });
  },
};
