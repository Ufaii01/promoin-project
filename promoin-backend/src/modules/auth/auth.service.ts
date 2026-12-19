import bcrypt from "bcryptjs";
import { conflict, notImplemented, unauthorized } from "../../common/errors/http-error";
import { isGoogleConfigured, verifyGoogleIdToken } from "../../lib/google";
import { signToken } from "../../lib/jwt";
import { authRepository } from "./auth.repository";

const BCRYPT_ROUNDS = 10;
// Hash palsu untuk menyamakan waktu respons saat email tidak terdaftar.
const DUMMY_HASH = bcrypt.hashSync("promoin-dummy-password", BCRYPT_ROUNDS);

type UserRow = NonNullable<Awaited<ReturnType<typeof authRepository.findByEmail>>>;

/** Bentuk user yang aman dikirim ke klien (tanpa hash password). */
export function publicUser(u: UserRow) {
  return { id: u.id, email: u.email, name: u.name, role: u.role, hasPassword: u.passwordHash !== null, hasGoogle: u.googleId !== null };
}

const session = (u: UserRow) => ({ token: signToken(u), user: publicUser(u) });

export const authService = {
  async register(input: { name: string; email: string; password: string }) {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      // Tidak disambungkan otomatis: belum ada verifikasi email, jadi siapa pun bisa mengaku pemilik email itu.
      throw conflict(existing.passwordHash ? "Email sudah terdaftar. Silakan masuk" : "Email ini terdaftar lewat Google. Silakan masuk dengan Google");
    }
    const user = await authRepository.create({
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    });
    return session(user);
  },

  async login(input: { email: string; password: string }) {
    const user = await authRepository.findByEmail(input.email);
    const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (user && !user.passwordHash) throw unauthorized("Akun ini dibuat dengan Google. Silakan masuk dengan Google");
    if (!user || !ok) throw unauthorized("Email atau kata sandi salah");
    return session(user);
  },

  /** Masuk dengan Google: cari lewat googleId, lalu email (disambungkan), atau buat akun baru. */
  async google(idToken: string) {
    if (!isGoogleConfigured()) throw notImplemented("Masuk dengan Google belum diaktifkan di server");
    const profile = await verifyGoogleIdToken(idToken);
    if (!profile) throw unauthorized("Token Google tidak valid");
    if (!profile.emailVerified) throw unauthorized("Email Google kamu belum terverifikasi");

    const email = profile.email.toLowerCase();
    const byGoogle = await authRepository.findByGoogleId(profile.googleId);
    if (byGoogle) return session(byGoogle);

    const byEmail = await authRepository.findByEmail(email);
    if (byEmail) {
      if (byEmail.googleId) throw conflict("Email ini sudah tersambung ke akun Google lain");
      return session(await authRepository.linkGoogle(byEmail.id, profile.googleId));
    }

    return session(await authRepository.create({ email, name: profile.name, googleId: profile.googleId }));
  },
};
