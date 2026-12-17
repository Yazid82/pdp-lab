import 'server-only';
import { z } from 'zod';
import { productCodeSchema } from './params';

// Clés de traduction des messages de champ renvoyés à l'UI (ACT-5) : le message traduit, jamais le
// message zod brut (ACT-4).
export const CART_MESSAGE_KEYS = {
  qty: 'cart.error.qty',
  code: 'cart.error.code',
  form: 'cart.error.form',
} as const;

type FieldKey = keyof typeof CART_MESSAGE_KEYS;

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

/** Cookie du compteur panier lu côté serveur : modifiable par le client (S5, R5), donc revalidé. */
const cartCountSchema = z.coerce.number().int().min(0);

export function parseCartCount(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return 0;
  const parsed = cartCountSchema.safeParse(raw);
  return parsed.success ? parsed.data : 0;
}

/**
 * Un message par champ, avec le chemin zod du champ joint par des points [Conv]. `t` traduit les clés
 * de CART_MESSAGE_KEYS (getT côté serveur).
 */
export function toFieldErrors(error: z.ZodError, t: (key: string) => string): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    const key: FieldKey = path === 'qty' || path === 'code' ? path : 'form';
    fieldErrors[key] ??= t(CART_MESSAGE_KEYS[key]);
  }
  return fieldErrors;
}
