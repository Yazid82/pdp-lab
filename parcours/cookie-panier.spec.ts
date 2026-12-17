// Renommage du cookie panier, étape E1 « lecture double » (module 17, P3) : le compteur lit
// `cart_count`, sinon `cartCount` ; `cart_count` l'emporte, même invalide. Sur la PDP (îlot CartCount,
// après hydratation) et sur l'accueil (Pages Router, lib/initApp.ts).
import { expect, test } from '@playwright/test';
import { addToCart, BASE, cartCount, pdpUrl, setCookies, waitHydrated, waitReady } from '../e2e/helpers';

const HOME = new URL('/', BASE).toString();

const CASES = [
  { name: 'seulement cartCount=3 (P3-1)', cookie: 'cartCount=3', expected: 3 },
  { name: 'seulement cart_count=5 (P3-2)', cookie: 'cart_count=5', expected: 5 },
  { name: 'les deux, 5 et 3 (P3-3)', cookie: 'cart_count=5; cartCount=3', expected: 5 },
  { name: 'cart_count invalide et cartCount=3 (P3-4)', cookie: 'cart_count=abc; cartCount=3', expected: 0 },
];

for (const c of CASES) {
  test(`COOKIE-PANIER PDP : ${c.name} → ${c.expected}`, async ({ page, context }) => {
    await setCookies(context, c.cookie);
    await page.goto(pdpUrl());
    await waitHydrated(page);
    await expect.poll(() => cartCount(page)).toBe(c.expected);
  });

  test(`COOKIE-PANIER accueil : ${c.name} → ${c.expected} (P3-6)`, async ({ page, context }) => {
    await setCookies(context, c.cookie);
    await page.goto(HOME);
    await expect(page.getByTestId('cart-count')).toContainText(`(${c.expected})`);
  });
}

// Écriture double, étape E2 (P3-8) : un visiteur qui n'a que l'ancien cookie ajoute au panier ; le
// navigateur reçoit les deux cookies avec la même valeur, et le compteur suit.
test('COOKIE-PANIER E2 : seulement cartCount=3, ajout de 2 → cart_count=5 et cartCount=5', async ({ page, context }) => {
  await setCookies(context, 'cartCount=3');
  await page.goto(pdpUrl());
  await waitReady(page);
  await addToCart(page, '2');
  await expect.poll(() => cartCount(page)).toBe(5);
  const jar = Object.fromEntries((await context.cookies()).map((c) => [c.name, c.value]));
  expect(jar['cart_count']).toBe('5');
  expect(jar['cartCount']).toBe('5');
});

