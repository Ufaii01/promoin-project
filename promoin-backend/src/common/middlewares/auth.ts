import type { RequestHandler } from "express";
import { forbidden, unauthorized } from "../errors/http-error";
import { verifyToken } from "../../lib/jwt";
import { prisma } from "../../lib/prisma";
import "../types/auth";

/** Wajib login. Memasang `req.user` dari token `Authorization: Bearer <token>`. */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw unauthorized();

  const id = verifyToken(token);
  if (!id) throw unauthorized("Sesi kamu sudah berakhir. Silakan masuk lagi");

  // Cek ke database supaya akun yang sudah dihapus tidak bisa memakai token lama.
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, role: true } });
  if (!user) throw unauthorized("Sesi kamu sudah berakhir. Silakan masuk lagi");

  req.user = user;
  next();
};

/** Opsional login: jika ada token valid, pasang `req.user`; jika tidak ada/tidak valid, lanjut tanpa error. */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme === "Bearer" && token) {
    const id = verifyToken(token);
    if (id) {
      const user = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, role: true } });
      if (user) req.user = user;
    }
  }
  next();
};

/** Wajib role ADMIN. Pakai setelah requireAuth. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== "ADMIN") throw forbidden("Halaman ini khusus admin");
  next();
};
