import { describe, expect, it } from "vitest";
import { todayWib, wibDayRange, wibMonthRange } from "../src/common/domain/time";
import { prisma } from "../src/lib/prisma";
import { api, newUser } from "./helpers";

const promoId = async (title: string) => (await prisma.promo.findFirstOrThrow({ where: { title } })).id;

describe("simpan promo (FR-13, US-05)", () => {
  it("simpan → 201, simpan lagi → 200 tanpa data ganda (idempotent)", async () => {
    const u = await newUser();
    const id = await promoId("Diskon 30% Kopi Susu Gula Aren");
    const first = await api().post(`/me/saved-promos/${id}`).set(u.headers);
    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({ promoId: id, origin: "MANUAL" });
    const second = await api().post(`/me/saved-promos/${id}`).set(u.headers);
    expect(second.status).toBe(200);
    expect(await prisma.savedPromo.count({ where: { userId: u.id, promoId: id } })).toBe(1);
  });

  it("dua klik bersamaan tetap satu data", async () => {
    const u = await newUser();
    const id = await promoId("Diskon 40% Koleksi Linen");
    const results = await Promise.all([1, 2, 3].map(() => api().post(`/me/saved-promos/${id}`).set(u.headers)));
    expect(results.every((r) => r.status === 201 || r.status === 200)).toBe(true);
    expect(await prisma.savedPromo.count({ where: { userId: u.id, promoId: id } })).toBe(1);
  });

  it("daftar, ids, lalu hapus (204, idempotent)", async () => {
    const u = await newUser();
    const id = await promoId("Cashback 10% Pakai OVO");
    await api().post(`/me/saved-promos/${id}`).set(u.headers);

    const list = await api().get("/me/saved-promos").set(u.headers);
    expect(list.status).toBe(200);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0]).toMatchObject({ id, origin: "MANUAL", savedAt: expect.any(String), brand: { slug: "kilau-aksesori" } });

    expect((await api().get("/me/saved-promos/ids").set(u.headers)).body.data).toEqual([id]);

    expect((await api().delete(`/me/saved-promos/${id}`).set(u.headers)).status).toBe(204);
    expect((await api().delete(`/me/saved-promos/${id}`).set(u.headers)).status).toBe(204);
    expect((await api().get("/me/saved-promos/ids").set(u.headers)).body.data).toEqual([]);
  });

  it("promo DRAFT atau tidak ada → 404, sudah berakhir → 400, id rusak → 400", async () => {
    const u = await newUser();
    expect((await api().post(`/me/saved-promos/${await promoId("Beli 2 Kaos Gratis 1")}`).set(u.headers)).status).toBe(404);
    expect((await api().post("/me/saved-promos/999999").set(u.headers)).status).toBe(404);
    expect((await api().post(`/me/saved-promos/${await promoId("Harga Spesial Boba Rp10 Ribu")}`).set(u.headers)).status).toBe(400);
    expect((await api().post("/me/saved-promos/abc").set(u.headers)).status).toBe(400);
    expect((await api().delete("/me/saved-promos/999999").set(u.headers)).status).toBe(404);
  });

  it("tanpa login → 401", async () => {
    expect((await api().get("/me/saved-promos")).status).toBe(401);
    expect((await api().post("/me/saved-promos/1")).status).toBe(401);
    expect((await api().get("/me/calendar")).status).toBe(401);
  });

  it("simpanan user lain tidak terlihat (cegah IDOR, US-14)", async () => {
    const a = await newUser();
    const b = await newUser();
    await api().post(`/me/saved-promos/${await promoId("Diskon 30% Kopi Susu Gula Aren")}`).set(a.headers);
    expect((await api().get("/me/saved-promos").set(b.headers)).body.meta.total).toBe(0);
  });

  it("status=ended berisi promo tersimpan yang sudah berakhir; ARCHIVED tidak tampil", async () => {
    const u = await newUser();
    // Disimpan saat masih berlaku (disisipkan langsung karena sekarang sudah berakhir / diarsipkan).
    await prisma.savedPromo.createMany({
      data: [
        { userId: u.id, promoId: await promoId("Harga Spesial Boba Rp10 Ribu") },
        { userId: u.id, promoId: await promoId("Promo Ulang Tahun Kopi Senja") },
      ],
    });
    const ended = await api().get("/me/saved-promos").query({ status: "ended" }).set(u.headers);
    expect(ended.body.data.map((p: { title: string }) => p.title)).toEqual(["Harga Spesial Boba Rp10 Ribu"]);
    expect((await api().get("/me/saved-promos").set(u.headers)).body.meta.total).toBe(0);
  });
});

describe("GET /me/calendar (FR-14)", () => {
  it("jumlah promo per tanggal mengikuti periode dan hari berlaku", async () => {
    const u = await newUser();
    const fridayId = await promoId("Beli 1 Gratis 1 Hari Jumat"); // hanya Jumat
    const weekdayId = await promoId("AYCE Berempat Rp119 Ribu per Orang"); // Senin–Jumat
    await api().post(`/me/saved-promos/${fridayId}`).set(u.headers);
    await api().post(`/me/saved-promos/${weekdayId}`).set(u.headers);

    const month = todayWib().slice(0, 7);
    const res = await api().get("/me/calendar").query({ month }).set(u.headers);
    expect(res.status).toBe(200);
    expect(res.body.data.month).toBe(month);
    expect(res.body.data.days).toHaveLength(wibMonthRange(month).dates.length);
    expect(res.body.data.promos.map((p: { id: number }) => p.id).sort()).toEqual([fridayId, weekdayId].sort());

    const promos = new Map(res.body.data.promos.map((p: { id: number; startsAt: string; endsAt: string }) => [p.id, p]));
    for (const day of res.body.data.days as Array<{ date: string; count: number; promoIds: number[] }>) {
      const { start, end, weekday } = wibDayRange(day.date);
      const inPeriod = (id: number) => {
        const p = promos.get(id) as { startsAt: string; endsAt: string };
        return Date.parse(p.startsAt) < end.getTime() && Date.parse(p.endsAt) > start.getTime();
      };
      const expected = [
        inPeriod(fridayId) && weekday === "FRI" ? fridayId : null,
        inPeriod(weekdayId) && !["SAT", "SUN"].includes(weekday) ? weekdayId : null,
      ].filter((x) => x !== null);
      expect(day.promoIds.sort(), day.date).toEqual(expected.sort());
      expect(day.count).toBe(day.promoIds.length);
    }
  });

  it("tanpa month → bulan ini; month tidak valid → 400", async () => {
    const u = await newUser();
    expect((await api().get("/me/calendar").set(u.headers)).body.data.month).toBe(todayWib().slice(0, 7));
    expect((await api().get("/me/calendar").query({ month: "2026-13" }).set(u.headers)).status).toBe(400);
    expect((await api().get("/me/calendar").query({ month: "Desember" }).set(u.headers)).status).toBe(400);
  });

  it("tanggal spesial = libur nasional bulan itu (Q7), tanpa cuti bersama", async () => {
    const u = await newUser();
    const march = await api().get("/me/calendar").query({ month: "2026-03" }).set(u.headers);
    expect(march.body.data.holidays).toEqual([
      { date: "2026-03-19", name: "Hari Suci Nyepi (Tahun Baru Saka 1948)" },
      { date: "2026-03-21", name: "Idulfitri 1447 H" },
      { date: "2026-03-22", name: "Idulfitri 1447 H" },
    ]);
    const dec = await api().get("/me/calendar").query({ month: "2027-12" }).set(u.headers);
    expect(dec.body.data.holidays.map((h: { date: string }) => h.date)).toEqual(["2027-12-25", "2027-12-26"]);
    const noData = await api().get("/me/calendar").query({ month: "2030-01" }).set(u.headers);
    expect(noData.body.data.holidays).toEqual([]);
  });
});
