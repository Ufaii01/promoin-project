import { notFound } from "../../common/errors/http-error";
import { brandReminderRepository } from "./brand-reminder.repository";

async function assertBrandExists(brandId: number) {
  if (!(await brandReminderRepository.brandExists(brandId))) throw notFound("Brand tidak ditemukan");
}

export const brandReminderService = {
  /** Semua brand yang diikuti (tidak berhalaman: jumlahnya kecil dan dipakai untuk status lonceng). */
  async list(userId: number, now = new Date()) {
    const rows = await brandReminderRepository.findByUser(userId, now);
    return rows.map(({ createdAt, brand: { _count, ...brand } }) => ({
      ...brand,
      activePromoCount: _count.promos,
      followedAt: createdAt,
    }));
  },

  /** Idempotent: mengikuti dua kali tidak membuat data ganda. `created` false jika sudah diikuti. */
  async follow(userId: number, brandId: number) {
    await assertBrandExists(brandId);
    const existing = await brandReminderRepository.find(userId, brandId);
    if (existing) return { created: false, reminder: existing };
    try {
      return { created: true, reminder: await brandReminderRepository.create(userId, brandId) };
    } catch (e) {
      // Dua klik bersamaan: yang kedua kena unique constraint, anggap sudah diikuti.
      const again = await brandReminderRepository.find(userId, brandId);
      if (again) return { created: false, reminder: again };
      throw e;
    }
  },

  /** Idempotent: berhenti mengikuti brand yang tidak diikuti tetap berhasil. 404 hanya jika brandnya tidak ada. */
  async unfollow(userId: number, brandId: number) {
    await assertBrandExists(brandId);
    await brandReminderRepository.delete(userId, brandId);
  },
};
