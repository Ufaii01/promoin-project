import { prisma } from "../../lib/prisma";

export const userRepository = {
  findProfile: (id: number) =>
    prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, passwordHash: true, googleId: true, createdAt: true },
    }),
};
