import request from "supertest";
import { createApp } from "../src/app";

export const api = () => request(createApp());

/** Login lalu kembalikan header Authorization. */
export async function authHeader(email: string, password: string) {
  const res = await api().post("/auth/login").send({ email, password });
  if (res.status !== 200) throw new Error(`Login gagal untuk ${email}: ${res.status} ${JSON.stringify(res.body)}`);
  return { Authorization: `Bearer ${res.body.data.token}` };
}

export const asUser = () => authHeader("user@promoin.local", "user12345");
export const asAdmin = () => authHeader("admin@promoin.local", process.env.SEED_ADMIN_PASSWORD || "admin12345");

/** Daftarkan user baru (data bersih) lalu kembalikan id dan header Authorization. */
export async function newUser() {
  const email = `t${Date.now()}${Math.floor(Math.random() * 1e6)}@contoh.id`;
  const res = await api().post("/auth/register").send({ name: "Penguji", email, password: "rahasia123" });
  if (res.status !== 201) throw new Error(`Daftar gagal: ${res.status} ${JSON.stringify(res.body)}`);
  return { id: res.body.data.user.id as number, headers: { Authorization: `Bearer ${res.body.data.token}` } };
}
