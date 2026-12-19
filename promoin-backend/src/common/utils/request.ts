import { z } from "zod";

/** Query `page` & `limit` standar: page ≥ 1, limit 1–50 (bawaan 20). */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** Param id angka positif, misalnya `/promos/:id`. */
export const idParam = (name = "id") =>
  z.object({ [name]: z.coerce.number({ error: `${name} harus angka` }).int({ error: `${name} harus angka bulat` }).positive({ error: `${name} harus angka positif` }) });

export function parseId(params: unknown, name = "id"): number {
  const parsed = idParam(name).parse(params) as Record<string, number>;
  return parsed[name]!;
}
