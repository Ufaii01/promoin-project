import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

export const brandAdminRepository = {
  findAllBrands() {
    return prisma.brand.findMany({
      orderBy: { name: "asc" },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        branches: { orderBy: [{ city: "asc" }, { name: "asc" }] },
        _count: { select: { promos: true } },
      },
    });
  },

  findBrandById(id: number) {
    return prisma.brand.findUnique({ where: { id } });
  },

  findCategoryById(id: number) {
    return prisma.category.findUnique({ where: { id } });
  },

  createBrand(data: Prisma.BrandUncheckedCreateInput) {
    return prisma.brand.create({
      data,
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
  },

  updateBrand(id: number, data: Prisma.BrandUncheckedUpdateInput) {
    return prisma.brand.update({
      where: { id },
      data,
      include: { category: { select: { id: true, name: true, slug: true } } },
    });
  },

  findBranchById(id: number) {
    return prisma.branch.findUnique({ where: { id } });
  },

  createBranch(data: Prisma.BranchUncheckedCreateInput) {
    return prisma.branch.create({ data });
  },

  updateBranch(id: number, data: Prisma.BranchUncheckedUpdateInput) {
    return prisma.branch.update({ where: { id }, data });
  },
};
