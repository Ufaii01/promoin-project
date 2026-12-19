import { prisma } from "../../lib/prisma";

export const categoryRepository = {
  findAll() {
    return prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    });
  },
};
