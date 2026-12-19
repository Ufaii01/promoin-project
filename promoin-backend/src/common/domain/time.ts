/** Semua aturan tanggal Promoin memakai WIB (UTC+7, tanpa daylight saving). */
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
export type WeekdayCode = (typeof WEEKDAYS)[number];

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function todayWib(now = new Date()): string {
  return new Date(now.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** true jika string YYYY-MM-DD adalah tanggal kalender yang valid. */
export function isValidDate(value: string): boolean {
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!));
  return d.toISOString().slice(0, 10) === value;
}

/** Awal dan akhir (eksklusif) satu hari WIB, dalam UTC. */
export function wibDayRange(date: string): { start: Date; end: Date; weekday: WeekdayCode } {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const utcMidnight = Date.UTC(y, m - 1, d);
  return {
    start: new Date(utcMidnight - WIB_OFFSET_MS),
    end: new Date(utcMidnight - WIB_OFFSET_MS + DAY_MS),
    weekday: WEEKDAYS[new Date(utcMidnight).getUTCDay()]!,
  };
}

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const isValidMonth = (value: string) => MONTH_RE.test(value);

/** Bulan WIB saat ini, format YYYY-MM. */
export const currentMonthWib = (now = new Date()) => todayWib(now).slice(0, 7);

/** Semua tanggal (YYYY-MM-DD) dalam satu bulan, plus awal dan akhir (eksklusif) bulan itu dalam UTC. */
export function wibMonthRange(month: string): { start: Date; end: Date; dates: string[] } {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dates = Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  return { start: wibDayRange(dates[0]!).start, end: wibDayRange(dates.at(-1)!).end, dates };
}
