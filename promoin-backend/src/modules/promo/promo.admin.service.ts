import type { Prisma, PromoChannel, PromoStatus, PromoType, SourceType, Weekday } from "../../generated/prisma/client";
import { badRequest, notFound } from "../../common/errors/http-error";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { notificationService } from "../notification/notification.service";
import { promoAdminRepository } from "./promo.admin.repository";

export interface AdminPromoListQuery extends PageQuery {
  status?: PromoStatus;
  brandId?: number;
  q?: string;
}

export interface AdminPromoInput {
  brandId: number;
  categoryId: number;
  title: string;
  headline: string;
  description?: string | null;
  imageUrl?: string | null;
  type: PromoType;
  status?: PromoStatus;
  discountPercent?: number | null;
  buyQuantity?: number | null;
  freeQuantity?: number | null;
  cashbackPercent?: number | null;
  maxCashback?: number | null;
  normalPrice?: number | null;
  promoPrice?: number | null;
  minPurchase?: number | null;
  minPeople?: number | null;
  startsAt: Date;
  endsAt: Date;
  validDays?: Weekday[];
  dailyStartTime?: string | null;
  dailyEndTime?: string | null;
  channel?: PromoChannel;
  allBranches?: boolean;
  terms?: string[];
  exclusions?: string[];
  sourceType?: SourceType;
  sourceUrl?: string | null;
  sourcePostedAt?: Date | null;
  paymentMethodIds?: number[];
  branchIds?: number[];
}

type AdminPromoRow = NonNullable<Awaited<ReturnType<typeof promoAdminRepository.findById>>>;

export function serializeAdminPromo(row: AdminPromoRow) {
  const { brand, branches, paymentMethods, ...rest } = row;
  const { branches: brandBranches, ...brandInfo } = brand;
  const toBranch = (b: (typeof brandBranches)[number]) => ({
    ...b,
    latitude: b.latitude == null ? null : Number(b.latitude),
    longitude: b.longitude == null ? null : Number(b.longitude),
  });
  return {
    ...rest,
    brand: brandInfo,
    paymentMethods: paymentMethods.map((p) => p.paymentMethod),
    branches: (row.allBranches ? brandBranches : branches.map((b) => b.branch)).map(toBranch),
  };
}

async function validateRefs(brandId: number, categoryId: number, paymentMethodIds?: number[], branchIds?: number[]) {
  const [brand, category] = await promoAdminRepository.findBrandAndCategory(brandId, categoryId);
  if (!brand) throw notFound("Brand tidak ditemukan");
  if (!category) throw notFound("Kategori tidak ditemukan");

  if (paymentMethodIds?.length) {
    const count = await promoAdminRepository.countPaymentMethods(paymentMethodIds);
    if (count !== paymentMethodIds.length) throw badRequest("Satu atau lebih metode pembayaran tidak valid");
  }
  if (branchIds?.length) {
    const count = await promoAdminRepository.countBrandBranches(brandId, branchIds);
    if (count !== branchIds.length) throw badRequest("Satu atau lebih cabang tidak ditemukan pada brand ini");
  }
}

export const promoAdminService = {
  async list(q: AdminPromoListQuery) {
    const and: Prisma.PromoWhereInput[] = [];
    if (q.status) and.push({ status: q.status });
    if (q.brandId) and.push({ brandId: q.brandId });
    if (q.q) {
      const contains = { contains: q.q, mode: "insensitive" as const };
      and.push({ OR: [{ title: contains }, { headline: contains }, { brand: { name: contains } }] });
    }
    const where: Prisma.PromoWhereInput = and.length ? { AND: and } : {};
    const { skip, take } = toSkipTake(q);
    const [rows, total] = await Promise.all([
      promoAdminRepository.findMany({ where, skip, take }),
      promoAdminRepository.count(where),
    ]);
    return paginate(rows.map(serializeAdminPromo), total, q);
  },

  async create(input: AdminPromoInput) {
    if (input.endsAt <= input.startsAt) {
      throw badRequest("Tanggal berakhir harus setelah tanggal mulai");
    }
    const paymentMethodIds = [...new Set(input.paymentMethodIds ?? [])];
    const allBranches = input.allBranches ?? true;
    const branchIds = allBranches ? [] : [...new Set(input.branchIds ?? [])];

    await validateRefs(input.brandId, input.categoryId, paymentMethodIds, branchIds);

    const row = await promoAdminRepository.create(
      {
        brandId: input.brandId,
        categoryId: input.categoryId,
        title: input.title,
        headline: input.headline,
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
        type: input.type,
        status: input.status ?? "DRAFT",
        discountPercent: input.discountPercent ?? null,
        buyQuantity: input.buyQuantity ?? null,
        freeQuantity: input.freeQuantity ?? null,
        cashbackPercent: input.cashbackPercent ?? null,
        maxCashback: input.maxCashback ?? null,
        normalPrice: input.normalPrice ?? null,
        promoPrice: input.promoPrice ?? null,
        minPurchase: input.minPurchase ?? null,
        minPeople: input.minPeople ?? null,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        validDays: input.validDays ?? [],
        dailyStartTime: input.dailyStartTime ?? null,
        dailyEndTime: input.dailyEndTime ?? null,
        channel: input.channel ?? "ALL",
        allBranches,
        terms: input.terms ?? [],
        exclusions: input.exclusions ?? [],
        sourceType: input.sourceType ?? "MANUAL",
        sourceUrl: input.sourceUrl ?? null,
        sourcePostedAt: input.sourcePostedAt ?? null,
        checkedAt: new Date(),
      },
      paymentMethodIds,
      branchIds,
    );
    if (row.status === "PUBLISHED") {
      await notificationService.notifyNewPromo(row);
    }
    return serializeAdminPromo(row);
  },

  async update(id: number, input: Partial<AdminPromoInput>) {
    const existing = await promoAdminRepository.findById(id);
    if (!existing) throw notFound("Promo tidak ditemukan");

    const startsAt = input.startsAt ?? existing.startsAt;
    const endsAt = input.endsAt ?? existing.endsAt;
    if (endsAt <= startsAt) {
      throw badRequest("Tanggal berakhir harus setelah tanggal mulai");
    }

    const brandId = input.brandId ?? existing.brand.id;
    const categoryId = input.categoryId ?? existing.category.id;
    const paymentMethodIds = input.paymentMethodIds !== undefined ? [...new Set(input.paymentMethodIds)] : undefined;
    const allBranches = input.allBranches ?? existing.allBranches;
    const branchIds = allBranches
      ? input.allBranches === true ? [] : undefined
      : input.branchIds !== undefined ? [...new Set(input.branchIds)] : undefined;

    await validateRefs(brandId, categoryId, paymentMethodIds, branchIds);

    const { paymentMethodIds: _pm, branchIds: _br, ...fields } = input;
    const row = await promoAdminRepository.update(
      id,
      { ...fields, checkedAt: new Date() },
      paymentMethodIds,
      branchIds,
    );
    if (existing.status !== "PUBLISHED" && row.status === "PUBLISHED") {
      await notificationService.notifyNewPromo(row);
    }
    return serializeAdminPromo(row);
  },

  async updateStatus(id: number, status: PromoStatus) {
    const existing = await promoAdminRepository.findById(id);
    if (!existing) throw notFound("Promo tidak ditemukan");
    const row = await promoAdminRepository.updateStatus(id, status);
    if (existing.status !== "PUBLISHED" && row.status === "PUBLISHED") {
      await notificationService.notifyNewPromo(row);
    }
    return serializeAdminPromo(row);
  },

  async remove(id: number) {
    const existing = await promoAdminRepository.findById(id);
    if (!existing) throw notFound("Promo tidak ditemukan");
    await promoAdminRepository.delete(id);
  },
};


