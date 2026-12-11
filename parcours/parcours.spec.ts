// Parcours entre deux fiches (docs/audit-tests.md, R1 et R2) : navigation client A → B par une
// recommandation, puis bouton Retour. Les outils viennent des filets (e2e/helpers.ts, non modifié).
import { expect, test, type Page } from '@playwright/test';
import products from '../data/products.json';
import { addToCart, cartCount, eventsOf, pdpUrl, REF, waitReady } from '../e2e/helpers';

const A = { code: REF.code, name: REF.name, path: new URL(pdpUrl()).pathname, price: REF.publicPrice };

/** Fiche B : la première recommandation de A, lue dans la page. */
async function firstRecommendation(page: Page) {
  const link = page.getByTestId('recommendations').getByRole('link').first();
  const path = (await link.getAttribute('href')) ?? '';
  const code = path.split('/').pop() ?? '';
  const product = products.find((p) => p.code === code);
  if (!product) throw new Error(`recommandation inconnue : ${path}`);
  return { link, path, code, name: product.name, price: product.basePrice };
}

const mainImage = (page: Page) => page.getByRole('img', { name: /^Vue \d+$/ });
const price = (page: Page) => page.getByTestId('price');
const sessionLink = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'Se connecter (client test)' });
const pageViewPaths = async (page: Page) => (await eventsOf(page, 'page_view')).map((e) => e.path);
const productLoaded = async (page: Page, code: string) =>
  (await eventsOf(page, 'product_loaded')).filter((e) => e.code === code);

test('PARCOURS-1 : A → recommandation B en navigation client', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitReady(page);

  // État de A qui ne doit pas passer sur B (galerie) ou qui doit survivre (panier).
  await page.getByTestId('gallery-thumb').nth(3).click();
  await expect(mainImage(page)).toHaveAccessibleName('Vue 4');
  await addToCart(page, '2');
  await expect.poll(() => cartCount(page)).toBe(2);

  const b = await firstRecommendation(page);
  await b.link.click();
  await page.waitForURL(`**${b.path}`);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(b.name);
  await expect(price(page)).toContainText(`${b.price.toFixed(2)} €`);
  // Navigation client : le dataLayer de A est conservé et reçoit un page_view de plus, avec le chemin de B.
  await expect.poll(() => pageViewPaths(page)).toEqual([A.path, b.path]);
  await expect.poll(() => productLoaded(page, b.code)).toEqual([
    expect.objectContaining({ code: b.code, price: b.price }),
  ]);
  await expect.poll(() => cartCount(page)).toBe(2);
  await expect(mainImage(page)).toHaveAccessibleName('Vue 1');
  await expect(sessionLink(page)).toHaveAttribute('href', new RegExp(`back=${encodeURIComponent(b.path)}$`));
});

test('PARCOURS-2 : A → B → Retour affiche de nouveau A', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitReady(page);
  const b = await firstRecommendation(page);
  await b.link.click();
  await page.waitForURL(`**${b.path}`);
  await expect.poll(() => productLoaded(page, b.code)).toHaveLength(1);

  await page.goBack();
  await page.waitForURL(`**${A.path}`);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(A.name);
  await expect(price(page)).toContainText(`${A.price.toFixed(2)} €`);
  await expect.poll(() => pageViewPaths(page)).toEqual([A.path, b.path, A.path]);
  await expect(sessionLink(page)).toHaveAttribute('href', new RegExp(`back=${encodeURIComponent(A.path)}$`));
});
