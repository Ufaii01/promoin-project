import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma";
import { api, newUser } from "./helpers";

const idOf = async (title: string) => (await prisma.promo.findFirstOrThrow({ where: { title } })).id;

describe("PUT /promos/:id/vote", () => {
  let kopiId: number;
  let draftId: number;

  beforeAll(async () => {
    kopiId = await idOf("Diskon 30% Kopi Susu Gula Aren");
    draftId = await idOf("Beli 2 Kaos Gratis 1");
  });

  it("menolak tanpa login (401)", async () => {
    expect((await api().put(`/promos/${kopiId}/vote`).send({ isStillValid: true })).status).toBe(401);
  });

  it("vote dapat dibuat, diubah, dan direkap di detail promo (FR-09, FR-21)", async () => {
    const u1 = await newUser();
    const u2 = await newUser();

    const v1 = await api().put(`/promos/${kopiId}/vote`).set(u1.headers).send({ isStillValid: true });
    expect(v1.status).toBe(200);
    expect(v1.body.data.summary).toMatchObject({ validCount: 1, invalidCount: 0, total: 1, userVote: true });

    // u1 mengubah vote jadi false
    const v1b = await api().put(`/promos/${kopiId}/vote`).set(u1.headers).send({ isStillValid: false });
    expect(v1b.body.data.summary).toMatchObject({ validCount: 0, invalidCount: 1, total: 1, userVote: false });

    // u2 vote true
    await api().put(`/promos/${kopiId}/vote`).set(u2.headers).send({ isStillValid: true });

    // Detail promo tanpa login: userVote null
    const detailAnon = await api().get(`/promos/${kopiId}`);
    expect(detailAnon.body.data.voteSummary).toMatchObject({ validCount: 1, invalidCount: 1, total: 2, userVote: null });

    // Detail promo dengan login u1: userVote false
    const detailU1 = await api().get(`/promos/${kopiId}`).set(u1.headers);
    expect(detailU1.body.data.voteSummary.userVote).toBe(false);
  });

  it("promo DRAFT atau tidak ada → 404, input bukan boolean → 400", async () => {
    const u = await newUser();
    expect((await api().put(`/promos/${draftId}/vote`).set(u.headers).send({ isStillValid: true })).status).toBe(404);
    expect((await api().put("/promos/999999/vote").set(u.headers).send({ isStillValid: true })).status).toBe(404);
    expect((await api().put(`/promos/${kopiId}/vote`).set(u.headers).send({ isStillValid: "ya" })).status).toBe(400);
  });
});
