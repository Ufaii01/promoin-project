import rateLimit from "express-rate-limit";

/** Membatasi percobaan login/daftar: 20 kali per 10 menit per IP. Tidak aktif saat tes. */
export const authRateLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { message: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit", details: null },
});
