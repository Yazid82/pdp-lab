// Outils communs aux filets. Sélecteurs par rôle, libellé ou texte ; data-testid seulement
// quand aucun n'est possible. Le contrat complet est dans docs/architecture.md.
import { expect, type APIRequestContext, type BrowserContext, type Page } from '@playwright/test';

export const BASE = (process.env.PDP_BASE ?? 'http://localhost:3000/fr/produit').replace(/\/$/, '');
export const ORIGIN = new URL(BASE).origin;

export const REF = {
  code: 'G140804400',
  slug: 'coffret-coupe-moteur-pompe-1',
  name: 'Coffret coupe moteur pompe 1',
  publicPrice: 313.99,
  c1Price: 257.47,
  c2Price: 213.51,
  stock: 27,
} as const;

export const OUT_OF_STOCK = { code: 'G140804413', slug: 'coffret-vanne-inox-poign-e-14' } as const;

export const PERSONALIZED_PRICES = ['257.47', '213.51'] as const;
export const PERSONALIZED_LABEL = 'Votre prix client';

export function pdpUrl(slug: string = REF.slug, code: string = REF.code): string {
  return `${BASE}/${slug}/${code}`;
}

export type RawResponse = { status: number; headers: Record<string, string>; html: string };

/** Réponse HTTP brute (sans JS, sans suivre les redirections). */
export async function fetchRaw(
  request: APIRequestContext,
  url: string,
  cookie?: string,
  extraHeaders: Record<string, string> = {},
): Promise<RawResponse> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (cookie) headers.cookie = cookie;
  const res = await request.get(url, { headers, maxRedirects: 0 });
  return { status: res.status(), headers: res.headers(), html: await res.text() };
}

/** HTML sans les commentaires que React insère entre deux nœuds texte (`313.99<!-- --> €`). */
export function textOf(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

/** Pose des cookies (`a=1; b=2`) sur le contexte, pour l'origine testée. */
export async function setCookies(context: BrowserContext, cookie: string): Promise<void> {
  const cookies = cookie
    .split(';')
    .map((c) => c.trim())
    .filter(Boolean)
    .map((c) => {
      const [name, ...rest] = c.split('=');
      return { name, value: rest.join('='), url: ORIGIN };
    });
  if (cookies.length) await context.addCookies(cookies);
}

export type DataLayerEvent = { event: string; [key: string]: unknown };

export async function dataLayer(page: Page): Promise<DataLayerEvent[]> {
  return page.evaluate(() => {
    const dl: unknown = Reflect.get(window, 'dataLayer');
    if (!Array.isArray(dl)) return [];
    return dl
      .filter((e: unknown) => typeof e === 'object' && e !== null && typeof Reflect.get(e, 'event') === 'string')
      .map((e: object) => JSON.parse(JSON.stringify(e)) as DataLayerEvent);
  });
}

export async function eventsOf(page: Page, name: string): Promise<DataLayerEvent[]> {
  return (await dataLayer(page)).filter((e) => e.event === name);
}

async function waitForEvent(page: Page, name: string): Promise<void> {
  await expect.poll(async () => (await eventsOf(page, name)).length, { message: `événement ${name}` }).toBeGreaterThan(0);
}

/** Page hydratée : page_view est poussé après l'hydratation. */
export async function waitHydrated(page: Page): Promise<void> {
  await waitForEvent(page, 'page_view');
}

/** Page hydratée et prix connu (product_loaded) : on peut interagir. */
export async function waitReady(page: Page): Promise<void> {
  await waitHydrated(page);
  await waitForEvent(page, 'product_loaded');
}

/** Nombre affiché par le compteur panier (0 s'il n'affiche aucun nombre). */
export async function cartCount(page: Page): Promise<number> {
  const text = (await page.getByTestId('cart-count').textContent()) ?? '';
  const m = text.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

export async function addToCart(page: Page, qty: string): Promise<void> {
  await page.getByLabel('Quantité').fill(qty);
  await page.getByRole('button', { name: 'Ajouter au panier' }).click();
}

/** Coupe toutes les requêtes POST (API panier ou server action) pour simuler un échec réseau. */
export async function failPosts(page: Page): Promise<void> {
  await page.route('**/*', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
}

const HYDRATION_ERROR = /hydrat|#418|#423|#425/i;

/** Collecte les erreurs d'hydratation (console error et erreurs de page). */
export function collectHydrationErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && HYDRATION_ERROR.test(msg.text())) errors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    if (HYDRATION_ERROR.test(`${err.name} ${err.message}`)) errors.push(err.message);
  });
  return errors;
}
