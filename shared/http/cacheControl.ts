// Politique de cache de la PDP (spec D1). Fonctions pures : utilisées par middleware.ts et par la page.
export const PUBLIC_CACHE = 'public, s-maxage=3600, stale-while-revalidate=3600';
export const PRIVATE_CACHE = 'private, no-store';

// Un visiteur est « connecté » dès qu'il porte un cookie customerId non vide (identité simulée, R4).
export function isCustomer(customerId: string | undefined): boolean {
  return customerId !== undefined && customerId !== '';
}

export function cacheControlFor(customerId: string | undefined): string {
  return isCustomer(customerId) ? PRIVATE_CACHE : PUBLIC_CACHE;
}
