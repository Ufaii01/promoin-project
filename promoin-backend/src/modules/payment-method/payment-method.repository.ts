import { prisma } from "../../lib/prisma";

export const paymentMethodRepository = {
  findAll() {
    return prisma.paymentMethod.findMany({
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, type: true },
    });
  },
};
