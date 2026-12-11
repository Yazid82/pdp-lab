import 'server-only';
import { z } from 'zod';
import { productCodeSchema } from './params';

// Messages de champ renvoyés à l'UI (ACT-5). Aucune clé de traduction n'existe pour eux dans
// data/translations-fr.json : ils restent ici, et jamais le message zod brut (ACT-4).
export const CART_MESSAGES = {
  qty: 'La quantité doit être un nombre entier entre 1 et 999.',
  code: 'Code produit invalide.',
  form: 'Requête invalide.',
} as const;

/** Entrée de la server action addToCart (spec §4). */
export const addToCartSchema = z.object({
  code: productCodeSchema,
  qty: z.number().int().min(1).max(999),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

export type AddToCartResult =
  | { ok: true; count: number }
  | { ok: false; error: 'VALIDATION'; fieldErrors: Record<string, string> }
  | { ok: false; error: 'NOT_FOUND' };

/** Cookie `cartCount` lu côté serveur : modifiable par le client (S5, R5), donc revalidé. */
const cartCountSchema = z.coerce.number().int().min(0);

export function parseCartCount(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return 0;
  const parsed = cartCountSchema.safeParse(raw);
  return parsed.success ? parsed.data : 0;
}

/** Un message par champ, avec le chemin zod du champ joint par des points [Conv]. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    const key = path === 'qty' || path === 'code' ? path : 'form';
    fieldErrors[key] ??= CART_MESSAGES[key];
  }
  return fieldErrors;
}
