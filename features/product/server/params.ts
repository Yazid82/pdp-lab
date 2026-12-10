import 'server-only';
import { z } from 'zod';

/** Code produit : même règle que la server action (spec §4). */
export const productCodeSchema = z.string().regex(/^[A-Z0-9]{1,32}$/);

/** Paramètres de la route `/fr/produit-next/[slug]/[code]` (STAT-4). Le slug faux est corrigé par une redirection. */
export const productParamsSchema = z.object({
  slug: z.string().min(1).max(200),
  code: productCodeSchema,
});

export type ProductParams = z.infer<typeof productParamsSchema>;

/** Paramètres validés, ou null : un code hors schéma répond 404 sans appel au backend. */
export function parseProductParams(input: unknown): ProductParams | null {
  const result = productParamsSchema.safeParse(input);
  return result.success ? result.data : null;
}
