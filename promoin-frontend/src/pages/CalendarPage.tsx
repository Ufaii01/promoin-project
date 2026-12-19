import { CalendarDays, ChevronLeft, ChevronRight, GanttChart } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { meApi } from "../api/me";
import type { CalendarMonth, SavedPromoCard } from "../api/types";
import { PromoCard, PromoCardSkeleton } from "../components/PromoCard";
import { formatDate, PROMO_TYPE_LABEL, wibDateKey } from "../lib/format";
import { useAsync } from "../lib/use-async";
import { usePagedList } from "../lib/use-paged-list";
import { useSaved } from "../saved/SavedContext";
import "./calendar.css";

type View = "bulan" | "timeline";
const WEEK_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const DAY = 86400000;

const isMonth = (v: string | null): v is string => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

/** Kolom 0–6 (Senin–Minggu) untuk tanggal YYYY-MM-DD. */
const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const today = wibDateKey(new Date());
  const month = isMonth(params.get("bulan")) ? params.get("bulan")! : today.slice(0, 7);
  const view: View = params.get("tampilan") === "timeline" ? "timeline" : "bulan";
  const { version } = useSaved();

  const cal = useAsync(() => meApi.calendar(month), [month, version]);
  const [selected, setSelected] = useState<string>();

  function set(key: string, value: string | undefined) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function goMonth(delta: number) {
    setSelected(undefined);
    set("bulan", shiftMonth(month, delta));
  }

  return (
    <div className="container page">
      <header className="cal-head">
        <div>
          <h1>Kalender promo</h1>
          <p className="muted">Promo yang kamu simpan dengan tombol lonceng.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Tampilan kalender">
          {(
            [
              ["bulan", "Bulan", CalendarDays],
              ["timeline", "Timeline", GanttChart],
            ] as const
          ).map(([value, label, Icon]) => (
            <button key={value} type="button" role="tab" aria-selected={view === value} className="tab" onClick={() => set("tampilan", value === "bulan" ? undefined : value)}>
              <Icon size={16} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <section className="glass panel cal-panel" aria-labelledby="cal-month">
        <div className="cal-nav">
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => goMonth(-1)} aria-label="Bulan sebelumnya">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <h2 id="cal-month" aria-live="polite">
            {monthLabel(month)}
          </h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={() => goMonth(1)} aria-label="Bulan berikutnya">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          {month !== today.slice(0, 7) && (
            <button type="button" className="btn btn-ghost cal-today-btn" onClick={() => set("bulan", undefined)}>
              Bulan ini
            </button>
          )}
        </div>

        {cal.error && (
          <div className="empty" role="alert">
            <p className="error-text">{cal.error.message}</p>
            <button type="button" className="btn btn-ghost" onClick={cal.reload}>
              Coba lagi
            </button>
          </div>
        )}
        {!cal.data && cal.loading && <div className="skeleton cal-skeleton" aria-label="Memuat kalender" />}
        {cal.data &&
          (view === "bulan" ? (
            <MonthGrid data={cal.data} today={today} selected={selected} onSelect={setSelected} />
          ) : (
            <Timeline data={cal.data} today={today} />
          ))}
        {cal.data && <HolidayList holidays={cal.data.holidays} />}
        {cal.data && cal.data.promos.length === 0 && (
          <p className="muted cal-empty">
            Belum ada promo tersimpan di bulan ini. <Link to="/">Cari promo di beranda</Link>, lalu tekan tombol lonceng.
          </p>
        )}
      </section>

      {view === "bulan" && cal.data && selected && <DayList data={cal.data} date={selected} onClose={() => setSelected(undefined)} />}

      <SavedList />
    </div>
  );
}

function MonthGrid({ data, today, selected, onSelect }: { data: CalendarMonth; today: string; selected?: string; onSelect: (d?: string) => void }) {
  const lead = weekdayIndex(data.days[0]!.date);
  const holidays = new Map(data.holidays.map((h) => [h.date, h.name]));
  return (
    <div className="month-grid">
      <div className="month-row month-head" aria-hidden="true">
        {WEEK_HEAD.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="month-row month-days" role="group" aria-label="Tanggal">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead-${i}`} className="day-cell empty-cell" aria-hidden="true" />
        ))}
        {data.days.map((day) => {
          const n = Number(day.date.slice(8));
          const isToday = day.date === today;
          const holiday = holidays.get(day.date);
          const label = `${n} ${formatDate(day.date + "T05:00:00Z", { month: "long" })}${holiday ? ` (libur nasional: ${holiday})` : ""}: ${day.count ? `${day.count} promo` : "tidak ada promo"}${isToday ? ", hari ini" : ""}`;
          return (
            <button
              key={day.date}
              type="button"
              className={`day-cell${isToday ? " today" : ""}${day.count ? " has-promo" : ""}${selected === day.date ? " selected" : ""}${day.date < today ? " past" : ""}${holiday ? " holiday" : ""}`}
              aria-label={label}
              aria-pressed={selected === day.date}
              disabled={day.count === 0}
              onClick={() => onSelect(selected === day.date ? undefined : day.date)}
            >
              <span className="day-top">
                <span className="day-num">{n}</span>
                {holiday && (
                  <span className="day-holiday" aria-hidden="true">
                    {holiday}
                  </span>
                )}
              </span>
              {day.count > 0 && (
                <span className="day-count" aria-hidden="true">
                  {day.count}
                  <small> promo</small>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DayList({ data, date, onClose }: { data: CalendarMonth; date: string; onClose: () => void }) {
  const ids = new Set(data.days.find((d) => d.date === date)?.promoIds ?? []);
  const promos = data.promos.filter((p) => ids.has(p.id));
  const holiday = data.holidays.find((h) => h.date === date);
  return (
    <section className="stack" aria-labelledby="day-title">
      <div className="section-head">
        <div>
          <h2 id="day-title" className="section-title">
            Berlaku {formatDate(date + "T05:00:00Z", { weekday: "long", day: "numeric", month: "long" })}
          </h2>
          {holiday && <p className="holiday-text">Libur nasional: {holiday.name}</p>}
        </div>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Tutup
        </button>
      </div>
      <div className="promo-grid">
        {promos.map((p) => (
          <PromoCard key={p.id} promo={p} />
        ))}
      </div>
    </section>
  );
}

function Timeline({ data, today }: { data: CalendarMonth; today: string }) {
  const days = data.days.length;
  const monthStart = Date.parse(`${data.month}-01T00:00:00+07:00`);
  const pos = (t: number) => Math.min(Math.max((t - monthStart) / (days * DAY), 0), 1) * 100;
  const todayInMonth = today.startsWith(data.month);
  const todayLeft = pos(Date.parse(`${today}T12:00:00+07:00`));
  const holidayDates = new Set(data.holidays.map((h) => h.date));

  const rows = useMemo(
    () =>
      [...data.promos].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
    [data.promos],
  );

  if (rows.length === 0) return null;

  return (
    <div className="timeline" role="list" aria-label="Timeline promo tersimpan">
      <div className="timeline-scale" aria-hidden="true">
        {data.days.map((d) => {
          const n = Number(d.date.slice(8));
          return (
            <span key={d.date} className={d.date === today ? "today" : holidayDates.has(d.date) ? "holiday" : ""}>
              {n === 1 || n % 5 === 0 ? n : ""}
            </span>
          );
        })}
      </div>
      <div className="timeline-body">
        {data.holidays.map((h) => (
          <div
            key={h.date}
            className="holiday-band"
            style={{ left: `${pos(Date.parse(`${h.date}T00:00:00+07:00`))}%`, width: `${100 / days}%` }}
            title={h.name}
            aria-hidden="true"
          />
        ))}
        {todayInMonth && (
          <div className="today-line" style={{ left: `${todayLeft}%` }} aria-hidden="true">
            <span>Hari ini</span>
          </div>
        )}
        {rows.map((p) => {
          const left = pos(Date.parse(p.startsAt));
          const right = pos(Date.parse(p.endsAt));
          return (
            <div key={p.id} className="timeline-row" role="listitem">
              <Link
                to={`/promo/${p.id}`}
                className={`timeline-bar type-${p.type}`}
                style={{ left: `${left}%`, width: `max(${right - left}%, 8px)` }}
                aria-label={`${p.title}, ${p.brand.name}, ${formatDate(p.startsAt)} sampai ${formatDate(p.endsAt)}`}
              >
                <span className="timeline-text">
                  <b>{p.brand.name}</b> · {p.title}
                </span>
              </Link>
            </div>
          );
        })}
      </div>
      <ul className="timeline-legend" aria-label="Keterangan warna">
        {(["PERCENT_DISCOUNT", "BUY_X_GET_Y", "CASHBACK", "SPECIAL_PRICE"] as const).map((t) => (
          <li key={t}>
            <span className={`legend-dot type-${t}`} aria-hidden="true" />
            {PROMO_TYPE_LABEL[t]}
          </li>
        ))}
        {data.holidays.length > 0 && (
          <li>
            <span className="legend-dot legend-holiday" aria-hidden="true" />
            Libur nasional
          </li>
        )}
      </ul>
    </div>
  );
}

/** "Tanggal spesial" (Q7): libur nasional di bulan yang dibuka. */
function HolidayList({ holidays }: { holidays: CalendarMonth["holidays"] }) {
  if (holidays.length === 0) return null;
  return (
    <div className="holiday-list">
      <h3>Libur nasional</h3>
      <ul>
        {holidays.map((h) => (
          <li key={h.date}>
            <span className="holiday-date">{formatDate(h.date + "T05:00:00Z", { weekday: "short", day: "numeric", month: "short" })}</span>
            {h.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SavedList() {
  const [status, setStatus] = useState<"active" | "ended">("active");
  const { version } = useSaved();
  const list = usePagedList<SavedPromoCard>((page) => meApi.savedPromos({ status, page, limit: 8 }), `${status}:${version}`);

  return (
    <section className="stack" aria-labelledby="saved-title">
      <div className="section-head">
        <h2 id="saved-title" className="section-title">
          Promo tersimpan
        </h2>
        <div className="tabs" role="tablist" aria-label="Status promo tersimpan">
          {(
            [
              ["active", "Masih berlaku"],
              ["ended", "Sudah berakhir"],
            ] as const
          ).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={status === value} className="tab" onClick={() => setStatus(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {list.error && <p className="error-text">{list.error}</p>}
      {!list.loading && !list.error && list.items.length === 0 && (
        <div className="glass panel empty">
          <p className="muted">{status === "active" ? "Belum ada promo tersimpan yang masih berlaku." : "Belum ada promo tersimpan yang sudah berakhir."}</p>
        </div>
      )}
      <div className="promo-grid">
        {list.items.map((p) => (
          <PromoCard key={p.id} promo={p} />
        ))}
        {list.loading && Array.from({ length: 2 }, (_, i) => <PromoCardSkeleton key={i} />)}
      </div>
      {list.hasMore && (
        <button type="button" className="btn btn-ghost load-more" onClick={list.loadMore}>
          Muat lebih banyak
        </button>
      )}
    </section>
  );
}
