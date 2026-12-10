import type { ProductView } from './types';

/**
 * Règle « vendable » (D9) : aujourd'hui, un produit est vendable dès qu'il existe, même en rupture.
 * Elle est isolée ici pour pouvoir être durcie plus tard (par client, par stock…).
 */
export function isSellable(product: Pick<ProductView, 'code'> | null): boolean {
  return product !== null;
}
