/**
 * Hari libur nasional Indonesia (tanpa cuti bersama), dari SKB 3 Menteri:
 * - 2026: SKB No. 1497/2025, 2/2025, 5/2025
 * - 2027: SKB No. 1205/2026, 3/2026, 2/2026
 * Sumber: setneg.go.id. Tambahkan tahun berikutnya setiap SKB baru terbit (biasanya September).
 */
const HOLIDAYS: ReadonlyArray<readonly [date: string, name: string]> = [
  ["2026-01-01", "Tahun Baru 2026 Masehi"],
  ["2026-01-16", "Isra Mikraj Nabi Muhammad saw."],
  ["2026-02-17", "Tahun Baru Imlek 2577 Kongzili"],
  ["2026-03-19", "Hari Suci Nyepi (Tahun Baru Saka 1948)"],
  ["2026-03-21", "Idulfitri 1447 H"],
  ["2026-03-22", "Idulfitri 1447 H"],
  ["2026-04-03", "Wafat Yesus Kristus"],
  ["2026-04-05", "Kebangkitan Yesus Kristus (Paskah)"],
  ["2026-05-01", "Hari Buruh Internasional"],
  ["2026-05-14", "Kenaikan Yesus Kristus"],
  ["2026-05-27", "Iduladha 1447 H"],
  ["2026-05-31", "Hari Raya Waisak 2570 BE"],
  ["2026-06-01", "Hari Lahir Pancasila"],
  ["2026-06-16", "1 Muharam Tahun Baru Islam 1448 H"],
  ["2026-08-17", "Proklamasi Kemerdekaan"],
  ["2026-08-25", "Maulid Nabi Muhammad saw."],
  ["2026-12-25", "Kelahiran Yesus Kristus"],
  ["2027-01-01", "Tahun Baru 2027 Masehi"],
  ["2027-01-05", "Isra Mikraj Nabi Muhammad saw."],
  ["2027-02-06", "Tahun Baru Imlek 2578 Kongzili"],
  ["2027-03-08", "Hari Suci Nyepi (Tahun Baru Saka 1949)"],
  ["2027-03-10", "Idulfitri 1448 H"],
  ["2027-03-11", "Idulfitri 1448 H"],
  ["2027-03-26", "Wafat Yesus Kristus"],
  ["2027-03-28", "Kebangkitan Yesus Kristus (Paskah)"],
  ["2027-05-01", "Hari Buruh Internasional"],
  ["2027-05-06", "Kenaikan Yesus Kristus"],
  ["2027-05-17", "Iduladha 1448 H"],
  ["2027-05-20", "Hari Raya Waisak 2571 BE"],
  ["2027-06-01", "Hari Lahir Pancasila"],
  ["2027-06-06", "1 Muharam Tahun Baru Islam 1449 H"],
  ["2027-08-15", "Maulid Nabi Muhammad saw."],
  ["2027-08-17", "Proklamasi Kemerdekaan"],
  ["2027-12-25", "Kelahiran Yesus Kristus"],
  // Isra Mikraj jatuh dua kali di 2027 karena kalender Hijriah ±11 hari lebih pendek.
  ["2027-12-26", "Isra Mikraj Nabi Muhammad saw."],
];

/** Libur nasional pada bulan `YYYY-MM`, urut tanggal. Bulan di luar data → daftar kosong. */
export function nationalHolidays(month: string): Array<{ date: string; name: string }> {
  return HOLIDAYS.filter(([date]) => date.startsWith(`${month}-`)).map(([date, name]) => ({ date, name }));
}
