// SQUELETTE P3-E1 (tests rouges) : signatures définitives, valeurs volontairement fausses. Remplacé
// après la pose du verrou (docs/lots/module-17.md, critères P3-1 à P3-6).
//
// Cookie du compteur panier, renommé de `cartCount` en `cart_count` par « étendre puis contracter ».
// Sans `server-only` et sans zod : lu par l'îlot CartCount (navigateur), par l'accueil (lib/initApp.ts)
// et par la server action (qui revalide avec zod, cartSchema.ts).

/** Nouveau nom du cookie. */
export const CART_COOKIE = 'cart_count';
/** Ancien nom, encore lu jusqu'à la contraction (E4). */
export const LEGACY_CART_COOKIE = 'cartCount';

/** Valeur d'un cookie dans un en-tête `Cookie` ou `document.cookie` ; `undefined` s'il est absent. */
export function readCookieValue(cookieHeader: string, name: string): string | undefined {
  void cookieHeader;
  void name;
  return 'faux'; // volontairement faux
}

/** Règle de choix : `cart_count` présent (même invalide) l'emporte, sinon `cartCount`. */
export function pickRawCartCookie(current: string | undefined, legacy: string | undefined): string | undefined {
  void current;
  void legacy;
  return 'faux'; // volontairement faux
}

/** Valeur brute → compteur : entier ≥ 0, sinon 0 (le cookie est modifiable par le client, S5). */
export function toCartCount(raw: string | undefined): number {
  void raw;
  return -1; // volontairement faux
}

/** Compteur lu par le navigateur et l'accueil : règle de choix puis revalidation. */
export function cartCountFromCookies(get: (name: string) => string | undefined): number {
  void get;
  return -1; // volontairement faux
}
