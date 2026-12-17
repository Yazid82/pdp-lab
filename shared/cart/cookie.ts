// Cookie du compteur panier, renommé de `cartCount` en `cart_count` par « étendre puis contracter »
// (module 17, P3 ; docs/lots/module-17.md). Étape E1 : lecture double, `cart_count` l'emporte.
// Sans `server-only` et sans zod : lu par l'îlot CartCount (navigateur), par l'accueil (lib/initApp.ts)
// et par la server action, qui revalide avec zod (cartSchema.ts). Les deux règles « entier ≥ 0 » sont
// gardées d'accord par une table de cas commune (features/product/server/cartCountRule.test.ts).

/** Nouveau nom du cookie. */
export const CART_COOKIE = 'cart_count';
/** Ancien nom, encore lu jusqu'à la contraction (E4). */
export const LEGACY_CART_COOKIE = 'cartCount';

/** Valeur d'un cookie dans un en-tête `Cookie` ou `document.cookie` ; `undefined` s'il est absent. */
export function readCookieValue(cookieHeader: string, name: string): string | undefined {
  const prefix = `${name}=`;
  const part = cookieHeader
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(prefix));
  if (part === undefined) return undefined;
  const raw = part.slice(prefix.length);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // encodage invalide : la valeur brute, que la revalidation ramènera à 0
  }
}

/** Règle de choix : `cart_count` présent (même invalide) l'emporte, sinon `cartCount`. */
export function pickRawCartCookie(current: string | undefined, legacy: string | undefined): string | undefined {
  return current !== undefined ? current : legacy;
}

/** Valeur brute → compteur : entier ≥ 0, sinon 0 (le cookie est modifiable par le client, S5). */
export function toCartCount(raw: string | undefined): number {
  const value = Number(raw); // undefined → NaN, "" et " " → 0 : tous ramenés à 0 ci-dessous
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

/** Compteur lu par le navigateur et l'accueil : règle de choix puis revalidation. */
export function cartCountFromCookies(get: (name: string) => string | undefined): number {
  return toCartCount(pickRawCartCookie(get(CART_COOKIE), get(LEGACY_CART_COOKIE)));
}
