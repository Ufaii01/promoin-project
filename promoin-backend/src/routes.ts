import { Router, type RequestHandler } from "express";
import { notImplemented } from "./common/errors/http-error";
import { requireAdmin, requireAuth } from "./common/middlewares/auth";
import { authRoutes } from "./modules/auth/auth.routes";
import { brandReminderRoutes } from "./modules/brand-reminder/brand-reminder.routes";
import { brandRoutes } from "./modules/brand/brand.routes";
import { calendarRoutes } from "./modules/calendar/calendar.routes";
import { categoryRoutes } from "./modules/category/category.routes";
import { healthRoutes } from "./modules/health/health.routes";
import { paymentMethodRoutes } from "./modules/payment-method/payment-method.routes";
import { promoRoutes } from "./modules/promo/promo.routes";
import { savedPromoRoutes } from "./modules/saved-promo/saved-promo.routes";
import { userRoutes } from "./modules/user/user.routes";

export const router = Router();

router.use(healthRoutes);
router.use(categoryRoutes);
router.use(paymentMethodRoutes);
router.use(promoRoutes);
router.use(brandRoutes);
router.use(authRoutes);
router.use(userRoutes);
router.use(savedPromoRoutes);
router.use(calendarRoutes);
router.use(brandReminderRoutes);

// Endpoint yang belum dibuat. Setiap fitur di BACKLOG.md memindahkan barisnya ke modul sendiri.
const todo: RequestHandler = () => {
  throw notImplemented();
};
const pending: Array<[method: "get" | "post" | "put" | "patch" | "delete", path: string]> = [
  ["post", "/promos/compare"],
  ["get", "/me/notifications"],
  ["get", "/me/notifications/unread-count"],
  ["patch", "/me/notifications/read-all"],
  ["patch", "/me/notifications/:id/read"],
  ["put", "/promos/:id/vote"],
  ["post", "/promos/:id/reports"],
  ["get", "/admin/review"],
  ["get", "/admin/promos"],
  ["post", "/admin/promos"],
  ["put", "/admin/promos/:id"],
  ["delete", "/admin/promos/:id"],
  ["patch", "/admin/promos/:id/status"],
  ["post", "/admin/brands"],
  ["put", "/admin/brands/:id"],
  ["post", "/admin/brands/:brandId/branches"],
  ["put", "/admin/branches/:id"],
  ["get", "/admin/reports"],
  ["get", "/admin/reports/:id"],
  ["post", "/admin/reports/:id/resolve"],
];
for (const [method, path] of pending) {
  const guards = path.startsWith("/admin") ? [requireAuth, requireAdmin] : path.startsWith("/me") || /vote|reports$/.test(path) ? [requireAuth] : [];
  router[method](path, ...guards, todo);
}
