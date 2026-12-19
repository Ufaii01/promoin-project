import { http, type Page } from "./client";
import type { CalendarMonth, FollowedBrand, NotificationFilter, NotificationItem, SavedPromoCard } from "./types";

export const meApi = {
  savedIds: () => http.get<{ data: number[] }>("/me/saved-promos/ids").then((r) => r.data),
  savedPromos: (query: { status: "active" | "ended"; page?: number; limit?: number }) => http.get<Page<SavedPromoCard>>("/me/saved-promos", query),
  save: (promoId: number) => http.post<unknown>(`/me/saved-promos/${promoId}`),
  unsave: (promoId: number) => http.delete<void>(`/me/saved-promos/${promoId}`),
  calendar: (month: string) => http.get<{ data: CalendarMonth }>("/me/calendar", { month }).then((r) => r.data),
  brandReminders: () => http.get<{ data: FollowedBrand[] }>("/me/brand-reminders").then((r) => r.data),
  followBrand: (brandId: number) => http.post<unknown>(`/me/brand-reminders/${brandId}`),
  unfollowBrand: (brandId: number) => http.delete<void>(`/me/brand-reminders/${brandId}`),
  notifications: (query: { filter?: NotificationFilter; page?: number; limit?: number }) =>
    http.get<Page<NotificationItem>>("/me/notifications", query),
  unreadCount: () => http.get<{ data: { count: number } }>("/me/notifications/unread-count").then((r) => r.data.count),
  markNotificationRead: (id: number) => http.patch<{ data: { id: number; readAt: string } }>(`/me/notifications/${id}/read`),
  markAllNotificationsRead: () => http.patch<{ data: { updated: number } }>("/me/notifications/read-all"),
};
