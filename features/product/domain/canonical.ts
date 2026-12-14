// URL canonique d'une fiche produit (STAT-3, D10). Fonction pure, seule source de la règle : utilisée par
// middleware.ts (qui décide la redirection et son Cache-Control) et par la page (redirect() en filet).

/** Préfixe des fiches produit (URL finale depuis la bascule, L17a). */
export const PRODUCT_BASE = '/fr/produit';

/** Chemin d'une fiche : `/fr/produit/<slug>/<code>`. */
export function productPath(slug: string, code: string): string {
  return `${PRODUCT_BASE}/${code}/${slug}`;
}

/**
 * Chemin vers lequel rediriger, ou null si l'URL demandée est déjà canonique. Seul le slug peut être
 * faux : le produit a été trouvé par son code.
 */
export function canonicalProductPath(
  requested: { slug: string },
  product: { slug: string; code: string },
): string | null {
  return requested.slug === product.slug ? null : productPath(product.slug, product.code);
}
