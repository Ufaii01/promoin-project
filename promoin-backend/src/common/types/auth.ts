import type { Role } from "../../generated/prisma/enums";

/** User yang sedang login, dipasang oleh requireAuth di `req.user`. */
export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
