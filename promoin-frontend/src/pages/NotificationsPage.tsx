import { AlertTriangle, Bell, CheckCheck, Clock, FileCheck2, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { Link } from "react-router";
import { meApi } from "../api/me";
import type { NotificationFilter, NotificationItem, NotificationType } from "../api/types";
import { useToast } from "../components/Toast";
import { formatDate, wibDateKey } from "../lib/format";
import { usePagedList } from "../lib/use-paged-list";
import { useNotifications } from "../notifications/NotificationContext";
import "./notifications.css";

const FILTERS: Array<{ key: NotificationFilter; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "unread", label: "Belum dibaca" },
  { key: "ending", label: "Segera berakhir" },
  { key: "new", label: "Promo baru" },
  { key: "report", label: "Laporan" },
];

const TYPE_BADGE: Record<NotificationType, { label: string; cls: string }> = {
  NEW_PROMO: { label: "Promo baru", cls: "type-PERCENT_DISCOUNT" },
  PROMO_STARTING: { label: "Mulai hari ini", cls: "type-BUY_X_GET_Y" },
  PROMO_ENDING: { label: "Segera berakhir", cls: "type-SPECIAL_PRICE" },
  PROMO_ENDED: { label: "Berakhir", cls: "badge-neutral" },
  REPORT_RESOLVED: { label: "Laporan", cls: "type-CASHBACK" },
  PROMO_UPDATED: { label: "Diperbarui", cls: "type-PERCENT_DISCOUNT" },
  PROMO_REMOVED: { label: "Promo dihapus", cls: "type-SPECIAL_PRICE" },
};

function groupLabel(iso: string): string {
  const key = wibDateKey(new Date(iso));
  const now = new Date();
  const today = wibDateKey(now);
  const yesterday = wibDateKey(new Date(now.getTime() - 86400_000));
  const weekAgo = wibDateKey(new Date(now.getTime() - 7 * 86400_000));
  if (key === today) return "Hari ini";
  if (key === yesterday) return "Kemarin";
  if (key >= weekAgo) return "Minggu ini";
  return "Lebih lama";
}

function TypeIcon({ type }: { type: NotificationType }) {
  if (type === "NEW_PROMO" || type === "PROMO_STARTING") return <Sparkles size={18} aria-hidden="true" />;
  if (type === "PROMO_ENDING" || type === "PROMO_ENDED") return <Clock size={18} aria-hidden="true" />;
  if (type === "PROMO_REMOVED") return <AlertTriangle size={18} aria-hidden="true" />;
  if (type === "REPORT_RESOLVED" || type === "PROMO_UPDATED") return <FileCheck2 size={18} aria-hidden="true" />;
  return <Bell size={18} aria-hidden="true" />;
}

export function NotificationsPage() {
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [readIds, setReadIds] = useState<Set<number>>(() => new Set());
  const [allRead, setAllRead] = useState(false);
  const { unreadCount, decrementUnread, clearUnread, refreshUnread } = useNotifications();
  const toast = useToast();

  const fetchPage = useCallback(
    (page: number) => meApi.notifications({ filter, page, limit: 20 }),
    [filter],
  );
  const { items, loading, error, hasMore, loadMore, retry } = usePagedList<NotificationItem>(fetchPage, filter);

  async function markOne(item: NotificationItem) {
    if (item.readAt || allRead || readIds.has(item.id)) return;
    try {
      await meApi.markNotificationRead(item.id);
      setReadIds((prev) => new Set(prev).add(item.id));
      decrementUnread();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function markAll() {
    try {
      await meApi.markAllNotificationsRead();
      setAllRead(true);
      clearUnread();
      toast("Semua notifikasi ditandai dibaca");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  // Kelompokkan berurutan berdasarkan Hari ini / Kemarin / Minggu ini / Lebih lama
  const groups: Array<{ label: string; rows: NotificationItem[] }> = [];
  for (const item of items) {
    const label = groupLabel(item.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.rows.push(item);
    else groups.push({ label, rows: [item] });
  }

  return (
    <div className="container page stack">
      <div className="notif-head">
        <div>
          <h1>Notifikasi</h1>
          <p className="muted">Pengingat promo tersimpan, brand yang diikuti, dan hasil laporan.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-ghost" onClick={markAll}>
            <CheckCheck size={16} aria-hidden="true" />
            Tandai semua dibaca
          </button>
        )}
      </div>

      <div className="notif-filters" role="tablist" aria-label="Filter notifikasi">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            role="tab"
            aria-selected={filter === f.key}
            className={`chip${filter === f.key ? " active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && !items.length ? (
        <div className="stack">
          <div className="skeleton" style={{ height: 84, borderRadius: 18 }} />
          <div className="skeleton" style={{ height: 84, borderRadius: 18 }} />
        </div>
      ) : error ? (
        <div className="glass panel empty stack" role="alert">
          <p className="error-text">{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => { retry(); refreshUnread(); }}>
            Coba lagi
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="glass panel empty stack">
          <p className="muted">Belum ada notifikasi di kategori ini.</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link to="/" className="btn btn-primary">Jelajahi promo</Link>
          </div>
        </div>
      ) : (
        <div className="stack">
          {groups.map((g) => (
            <section key={g.label} className="stack">
              <h2 className="notif-group-title">{g.label}</h2>
              <ul className="notif-list">
                {g.rows.map((item) => {
                  const badge = TYPE_BADGE[item.type];
                  const isRead = Boolean(item.readAt || allRead || readIds.has(item.id));
                  const canOpenPromo = item.promo && item.type !== "PROMO_REMOVED" && item.promo.status === "PUBLISHED";
                  return (
                    <li key={item.id} className={`notif-card glass${isRead ? "" : " unread"}`}>
                      <div className="notif-icon">
                        <TypeIcon type={item.type} />
                      </div>
                      <div className="notif-body">
                        <div className="notif-meta">
                          <span className={`badge ${badge.cls}`}>{badge.label}</span>
                          <span className="muted" style={{ fontSize: 12 }}>
                            {formatDate(item.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <h3>{item.title}</h3>
                        <p className="muted">{item.body}</p>
                        <div className="notif-actions">
                          {canOpenPromo && (
                            <Link
                              to={`/promo/${item.promo!.id}`}
                              className="btn btn-ghost notif-link"
                              onClick={() => markOne(item)}
                            >
                              Lihat promo
                            </Link>
                          )}
                          {!isRead && (
                            <button type="button" className="btn btn-ghost notif-link" onClick={() => markOne(item)}>
                              Tandai dibaca
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {hasMore && (
            <div className="row" style={{ justifyContent: "center" }}>
              <button type="button" className="btn btn-ghost" onClick={loadMore} disabled={loading}>
                {loading ? "Memuat..." : "Muat lebih banyak"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
