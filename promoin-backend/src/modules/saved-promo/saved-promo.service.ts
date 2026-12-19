import type { Prisma } from "../../generated/prisma/client";
import { badRequest, notFound } from "../../common/errors/http-error";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { toPromoCard } from "../promo/promo.service";
import { savedPromoRepository } from "./saved-promo.repository";

export type SavedStatus = "active" | "ended";

/** Promo tersimpan yang masih tampil: hanya PUBLISHED (ARCHIVED/REMOVED hilang dari daftar dan kalender). */
export function savedWhere(userId: number, status: SavedStatus, now = new Date()): Prisma.SavedPromoWhereInput {
  return {
    userId,
    promo: { status: "PUBLISHED", endsAt: status === "active" ? { gt: now } : { lte: now } },
  };
}

export const savedPromoService = {
  /** Idempotent: menyimpan dua kali tidak membuat data ganda. `created` false jika sudah tersimpan. */
  async save(userId: number, promoId: number, now = new Date()) {
    const promo = await savedPromoRepository.findPromoStatus(promoId);
    if (!promo || promo.status !== "PUBLISHED") throw notFound("Promo tidak ditemukan");
    const existing = await savedPromoRepository.find(userId, promoId);
    if (existing) return { created: false, saved: existing };
    if (promo.endsAt <= now) throw badRequest("Promo ini sudah berakhir");
    try {
      return { created: true, saved: await savedPromoRepository.create(userId, promoId) };
    } catch (e) {
      // Dua klik bersamaan: yang kedua kena unique constraint, anggap sudah tersimpan.
      const again = await savedPromoRepository.find(userId, promoId);
      if (again) return { created: false, saved: again };
      throw e;
    }
  },

  /** Idempotent: menghapus yang tidak tersimpan tetap berhasil. 404 hanya jika promonya tidak ada. */
  async unsave(userId: number, promoId: number) {
    const promo = await savedPromoRepository.findPromoStatus(promoId);
    if (!promo) throw notFound("Promo tidak ditemukan");
    await savedPromoRepository.delete(userId, promoId);
  },

  async list(userId: number, status: SavedStatus, page: PageQuery, now = new Date()) {
    const where = savedWhere(userId, status, now);
    const orderBy: Prisma.SavedPromoOrderByWithRelationInput[] =
      status === "active" ? [{ promo: { endsAt: "asc" } }, { promoId: "asc" }] : [{ promo: { endsAt: "desc" } }, { promoId: "desc" }];
    const [rows, total] = await Promise.all([
      savedPromoRepository.findMany({ where, orderBy, ...toSkipTake(page) }),
      savedPromoRepository.count(where),
    ]);
    return paginate(
      rows.map((r) => ({ ...toPromoCard(r.promo), savedAt: r.createdAt, origin: r.origin })),
      total,
      page,
    );
  },

  /** Id semua promo aktif yang disimpan, untuk menandai tombol lonceng di kartu. */
  async ids(userId: number, now = new Date()) {
    const rows = await savedPromoRepository.findIds(savedWhere(userId, "active", now));
    return rows.map((r) => r.promoId);
  },
};
