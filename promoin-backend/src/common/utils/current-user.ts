import type { Request } from "express";
import { unauthorized } from "../errors/http-error";
import type { AuthUser } from "../types/auth";

/** User yang login. Selalu pakai ini untuk data /me, jangan id dari URL (cegah IDOR). */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw unauthorized();
  return req.user;
}
