import jwt from "jsonwebtoken";
import { env } from "./env";

interface TokenPayload {
  sub: string;
  role: string;
}

export function signToken(user: { id: number; role: string }): string {
  return jwt.sign({ role: user.role }, env().JWT_SECRET, {
    subject: String(user.id),
    expiresIn: env().JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
    algorithm: "HS256",
  });
}

/** id user dari token, atau null jika token tidak valid / kedaluwarsa. */
export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, env().JWT_SECRET, { algorithms: ["HS256"] }) as TokenPayload;
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
