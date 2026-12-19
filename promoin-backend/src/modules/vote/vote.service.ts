import { notFound } from "../../common/errors/http-error";
import { voteRepository } from "./vote.repository";

export const voteService = {
  async vote(userId: number, promoId: number, isStillValid: boolean) {
    const promo = await voteRepository.findPromoStatus(promoId);
    if (!promo || promo.status !== "PUBLISHED") throw notFound("Promo tidak ditemukan");

    await voteRepository.upsert(userId, promoId, isStillValid);
    const summary = await voteRepository.getSummary(promoId, userId);
    return { promoId, isStillValid, summary };
  },
};
