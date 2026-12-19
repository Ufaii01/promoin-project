import type { Prisma } from "../../generated/prisma/client";
import { paginate, toSkipTake, type PageQuery } from "../../common/types/pagination";
import { env } from "../../lib/env";
import { serializeAdminPromo } from "../promo/promo.admin.service";
import { reviewRepository } from "./review.repository";

export const reviewService = {
  async list(page: PageQuery) {
    const threshold = env().AI_CONFIDENCE_THRESHOLD;
    const where: Prisma.PromoWhereInput = {
      status: "DRAFT",
      OR: [
        { aiConfidence: { lt: threshold } },
        { aiIssues: { isEmpty: false } },
      ],
    };
    const { skip, take } = toSkipTake(page);
    const [rows, total] = await Promise.all([
      reviewRepository.findMany({ where, skip, take }),
      reviewRepository.count(where),
    ]);
    return paginate(rows.map(serializeAdminPromo), total, page);
  },
};
