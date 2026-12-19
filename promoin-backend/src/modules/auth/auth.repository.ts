import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

const userAuthSelect = {
  id: true, email: true, name: true, role: true, passwordHash: true, googleId: true,
} satisfies Prisma.UserSelect;

export const authRepository = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email }, select: userAuthSelect }),
  findByGoogleId: (googleId: string) => prisma.user.findUnique({ where: { googleId }, select: userAuthSelect }),
  create: (data: Prisma.UserCreateInput) => prisma.user.create({ data, select: userAuthSelect }),
  linkGoogle: (id: number, googleId: string) => prisma.user.update({ where: { id }, data: { googleId }, select: userAuthSelect }),
};
