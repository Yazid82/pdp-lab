// Politique de cache de la PDP (spec D1 ; 404 et redirection : décision du 2026-12-11, lot 5 des tests).
// Fonctions pures : utilisées par middleware.ts.
export const PUBLIC_CACHE = 'public, s-maxage=3600, stale-while-revalidate=3600';
export const PRIVATE_CACHE = 'private, no-store';
/** Un 404 n'est jamais mis en cache : le produit peut être créé ensuite. */
export const NOT_FOUND_CACHE = 'no-store';
/** La redirection de slug est la même pour tous les visiteurs : publique, mais courte. */
export const REDIRECT_CACHE = 'public, s-maxage=60';

/** Issue d'une requête PDP, décidée par le middleware avant le rendu. */
export type PdpOutcome = 'page' | 'notFound' | 'redirect';

// Un visiteur est « connecté » dès qu'il porte un cookie customerId non vide (identité simulée, R4).
export function isCustomer(customerId: string | undefined): boolean {
  return customerId !== undefined && customerId !== '';
}

export function cacheControlFor(customerId: string | undefined, outcome: PdpOutcome = 'page'): string {
  if (outcome === 'notFound') return NOT_FOUND_CACHE;
  if (outcome === 'redirect') return REDIRECT_CACHE;
  return isCustomer(customerId) ? PRIVATE_CACHE : PUBLIC_CACHE;
}
