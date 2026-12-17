'use server';
import 'server-only';
import { cookies } from 'next/headers';
import { isSellable } from '@/features/product/domain/sellable';
import { getT } from '@/shared/i18n/server';
import { getProduct } from './product';
import { CART_COOKIE, LEGACY_CART_COOKIE, pickRawCartCookie } from '@/shared/cart/cookie';
import { addToCartSchema, parseCartCount, toFieldErrors, type AddToCartResult } from './cartSchema';

/**
 * Server action : ajoute `qty` produits au panier (spec §4).
 * - Entrée validée par zod ; jamais d'exception vers l'UI [Conv].
 * - Anonyme accepté. isSellable ne dépend pas encore du client (D9) : customerId n'est pas lu ici
 *   tant que la règle n'est pas durcie.
 * - Le compteur est lu dans `cart_count`, sinon `cartCount` (module 17, E1), revalidé (S5) ; il est
 *   écrit dans les deux cookies, même valeur et mêmes attributs (E2), lisibles par le client (D2).
 * - La réponse ne contient aucun détail interne (ACT-4).
 */
export async function addToCart(input: unknown): Promise<AddToCartResult> {
  try {
    const parsed = addToCartSchema.safeParse(input);
    if (!parsed.success) {
      // Messages traduits côté serveur (L16) ; les traductions ne sont lues qu'en cas d'erreur.
      return { ok: false, error: 'VALIDATION', fieldErrors: toFieldErrors(parsed.error, await getT()) };
    }
    const { code, qty } = parsed.data;

    const product = await getProduct(code);
    if (!product || !isSellable(product)) return { ok: false, error: 'NOT_FOUND' };

    const store = await cookies();
    const raw = pickRawCartCookie(store.get(CART_COOKIE)?.value, store.get(LEGACY_CART_COOKIE)?.value);
    const count = parseCartCount(raw) + qty;
    // E2 : écriture double, pour qu'un retour au code d'avant E1 (qui ne lit que cartCount) garde le compte.
    const options = { path: '/', sameSite: 'lax', httpOnly: false } as const;
    store.set(CART_COOKIE, String(count), options);
    store.set(LEGACY_CART_COOKIE, String(count), options);
    return { ok: true, count };
  } catch {
    // Panne du backend : même réponse qu'un produit introuvable, sans détail (ACT-4).
    return { ok: false, error: 'NOT_FOUND' };
  }
}
