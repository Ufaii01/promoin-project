import jwt from "jsonwebtoken";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as google from "../src/lib/google";
import { prisma } from "../src/lib/prisma";
import { api, asAdmin, asUser } from "./helpers";

const unique = () => `u${Date.now()}${Math.floor(Math.random() * 1000)}@contoh.id`;

describe("POST /auth/register", () => {
  it("membuat akun, password di-hash, balikan token (US-14)", async () => {
    const email = unique();
    const res = await api().post("/auth/register").send({ name: "Sari", email: email.toUpperCase(), password: "rahasia123" });
    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toEqual({ id: expect.any(Number), email, name: "Sari", role: "USER", hasPassword: true, hasGoogle: false });
    const row = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(row.passwordHash).not.toBe("rahasia123");
    expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("email yang sudah terdaftar → 409", async () => {
    const res = await api().post("/auth/register").send({ name: "Lagi", email: "user@promoin.local", password: "rahasia123" });
    expect(res.status).toBe(409);
  });

  it("input tidak valid → 400 dengan detail per kolom", async () => {
    const res = await api().post("/auth/register").send({ name: "A", email: "bukan-email", password: "123" });
    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { path: string }) => d.path).sort()).toEqual(["email", "name", "password"]);
  });

  it("tidak bisa mendaftar dengan role ADMIN dari body", async () => {
    const res = await api().post("/auth/register").send({ name: "Jahil", email: unique(), password: "rahasia123", role: "ADMIN" });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("USER");
  });
});

describe("POST /auth/login", () => {
  it("benar → token", async () => {
    const res = await api().post("/auth/login").send({ email: " User@Promoin.local ", password: "user12345" });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe("user@promoin.local");
  });

  it("password salah dan email tidak terdaftar → 401 dengan pesan yang sama", async () => {
    const wrong = await api().post("/auth/login").send({ email: "user@promoin.local", password: "salah12345" });
    const unknown = await api().post("/auth/login").send({ email: unique(), password: "salah12345" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });
});

describe("GET /me", () => {
  it("profil pemilik token, tanpa hash password", async () => {
    const res = await api().get("/me").set(await asUser());
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ email: "user@promoin.local", role: "USER", hasPassword: true });
    expect(res.body.data).not.toHaveProperty("passwordHash");
  });

  it("tanpa token, token rusak, atau token kedaluwarsa → 401", async () => {
    expect((await api().get("/me")).status).toBe(401);
    expect((await api().get("/me").set("Authorization", "Bearer rusak")).status).toBe(401);
    const expired = jwt.sign({ role: "USER" }, process.env.JWT_SECRET!, { subject: "1", expiresIn: -10 });
    expect((await api().get("/me").set("Authorization", `Bearer ${expired}`)).status).toBe(401);
  });

  it("token dengan secret lain → 401", async () => {
    const forged = jwt.sign({ role: "ADMIN" }, "secret-palsu-yang-panjang-sekali", { subject: "1" });
    expect((await api().get("/me").set("Authorization", `Bearer ${forged}`)).status).toBe(401);
  });
});

describe("requireAdmin", () => {
  it("user biasa → 403, admin → lolos ke endpoint", async () => {
    expect((await api().get("/admin/review").set(await asUser())).status).toBe(403);
    expect((await api().get("/admin/review")).status).toBe(401);
    expect((await api().get("/admin/review").set(await asAdmin())).status).not.toBe(403);
  });
});

describe("POST /auth/google", () => {
  afterEach(() => vi.restoreAllMocks());

  it("server belum dikonfigurasi → 501", async () => {
    vi.spyOn(google, "isGoogleConfigured").mockReturnValue(false);
    const res = await api().post("/auth/google").send({ idToken: "x".repeat(20) });
    expect(res.status).toBe(501);
  });

  it("token tidak valid → 401", async () => {
    vi.spyOn(google, "isGoogleConfigured").mockReturnValue(true);
    vi.spyOn(google, "verifyGoogleIdToken").mockResolvedValue(null);
    expect((await api().post("/auth/google").send({ idToken: "x".repeat(20) })).status).toBe(401);
  });

  it("email belum terverifikasi → 401", async () => {
    vi.spyOn(google, "isGoogleConfigured").mockReturnValue(true);
    vi.spyOn(google, "verifyGoogleIdToken").mockResolvedValue({ googleId: "g-unverified", email: unique(), emailVerified: false, name: "X" });
    expect((await api().post("/auth/google").send({ idToken: "x".repeat(20) })).status).toBe(401);
  });

  it("email baru → buat akun tanpa password (US-13)", async () => {
    const email = unique();
    vi.spyOn(google, "isGoogleConfigured").mockReturnValue(true);
    vi.spyOn(google, "verifyGoogleIdToken").mockResolvedValue({ googleId: `g-${email}`, email, emailVerified: true, name: "Budi" });
    const res = await api().post("/auth/google").send({ idToken: "x".repeat(20) });
    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ email, name: "Budi", hasPassword: false, hasGoogle: true });

    // Akun Google tidak bisa login dengan password, dan tidak bisa "didaftarkan ulang" dengan password.
    expect((await api().post("/auth/login").send({ email, password: "apasaja123" })).status).toBe(401);
    expect((await api().post("/auth/register").send({ name: "Penyusup", email, password: "apasaja123" })).status).toBe(409);
  });

  it("email yang sudah terdaftar → tersambung ke akun yang sama (US-13)", async () => {
    const email = unique();
    const reg = await api().post("/auth/register").send({ name: "Dewi", email, password: "rahasia123" });
    vi.spyOn(google, "isGoogleConfigured").mockReturnValue(true);
    vi.spyOn(google, "verifyGoogleIdToken").mockResolvedValue({ googleId: `g-${email}`, email, emailVerified: true, name: "Dewi G" });
    const res = await api().post("/auth/google").send({ idToken: "x".repeat(20) });
    expect(res.body.data.user).toMatchObject({ id: reg.body.data.user.id, hasPassword: true, hasGoogle: true, name: "Dewi" });

    // Login berikutnya lewat googleId
    const again = await api().post("/auth/google").send({ idToken: "x".repeat(20) });
    expect(again.body.data.user.id).toBe(reg.body.data.user.id);
  });
});
