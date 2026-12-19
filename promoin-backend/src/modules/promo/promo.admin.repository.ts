import type { Prisma, PromoStatus } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import { promoDetailSelect } from "./promo.repository";

export const promoAdminSelect = {
  ...promoDetailSelect,
  aiConfidence: true,
  aiIssues: true,
} satisfies Prisma.PromoSelect;

export const promoAdminRepository = {
  count(where: Prisma.PromoWhereInput) {
    return prisma.promo.count({ where });
  },

  findMany(args: { where: Prisma.PromoWhereInput; skip: number; take: number }) {
    return prisma.promo.findMany({
      ...args,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: promoAdminSelect,
    });
  },

  findById(id: number) {
    return prisma.promo.findUnique({ where: { id }, select: promoAdminSelect });
  },

  findBrandAndCategory(brandId: number, categoryId: number) {
    return Promise.all([
      prisma.brand.findUnique({ where: { id: brandId }, select: { id: true } }),
      prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }),
    ]);
  },

  countPaymentMethods(ids: number[]) {
    return prisma.paymentMethod.count({ where: { id: { in: ids } } });
  },

  countBrandBranches(brandId: number, ids: number[]) {
    return prisma.branch.count({ where: { brandId, id: { in: ids } } });
  },

  create(
    data: Prisma.PromoUncheckedCreateInput,
    paymentMethodIds: number[],
    branchIds: number[],
  ) {
    return prisma.promo.create({
      data: {
        ...data,
        paymentMethods: paymentMethodIds.length
          ? { create: paymentMethodIds.map((paymentMethodId) => ({ paymentMethodId })) }
          : undefined,
        branches: branchIds.length
          ? { create: branchIds.map((branchId) => ({ branchId })) }
          : undefined,
      },
      select: promoAdminSelect,
    });
  },

  async update(
    id: number,
    data: Prisma.PromoUncheckedUpdateInput,
    paymentMethodIds?: number[],
    branchIds?: number[],
  ) {
    return prisma.$transaction(async (tx) => {
      if (paymentMethodIds !== undefined) {
        await tx.promoPaymentMethod.deleteMany({ where: { promoId: id } });
        if (paymentMethodIds.length) {
          await tx.promoPaymentMethod.createMany({
            data: paymentMethodIds.map((paymentMethodId) => ({ promoId: id, paymentMethodId })),
          });
        }
      }
      if (branchIds !== undefined) {
        await tx.promoBranch.deleteMany({ where: { promoId: id } });
        if (branchIds.length) {
          await tx.promoBranch.createMany({
            data: branchIds.map((branchId) => ({ promoId: id, branchId })),
          });
        }
      }
      return tx.promo.update({
        where: { id },
        data,
        select: promoAdminSelect,
      });
    });
  },

  updateStatus(id: number, status: PromoStatus) {
    return prisma.promo.update({
      where: { id },
      data: { status },
      select: promoAdminSelect,
    });
  },

  delete(id: number) {
    return prisma.promo.delete({ where: { id } });
  },
};
