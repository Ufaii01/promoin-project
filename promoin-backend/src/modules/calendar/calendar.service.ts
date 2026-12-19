import { nationalHolidays } from "../../common/domain/holidays";
import { wibDayRange, wibMonthRange } from "../../common/domain/time";
import { toPromoCard } from "../promo/promo.service";
import { calendarRepository } from "./calendar.repository";

export const calendarService = {
  /**
   * Kalender bulanan (FR-14): setiap tanggal berisi jumlah promo tersimpan yang berlaku hari itu
   * (periode + hari berlaku), bukan daftar lengkapnya. Daftar promo dikirim sekali di `promos`.
   */
  async month(userId: number, month: string) {
    const range = wibMonthRange(month);
    const rows = await calendarRepository.findSavedInRange(userId, range.start, range.end);
    const promos = rows.map((r) => ({ ...toPromoCard(r.promo), savedAt: r.createdAt, origin: r.origin }));

    const days = range.dates.map((date) => {
      const { start, end, weekday } = wibDayRange(date);
      const promoIds = promos
        .filter((p) => p.startsAt < end && p.endsAt > start && (p.validDays.length === 0 || p.validDays.includes(weekday)))
        .map((p) => p.id);
      return { date, count: promoIds.length, promoIds };
    });

    // Q7: "tanggal spesial" di Kalender = hari libur nasional.
    return { month, days, promos, holidays: nationalHolidays(month) };
  },
};
