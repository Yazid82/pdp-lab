// Rouges sur l'ancienne page par construction : ils deviennent verts avec la migration.
import { expect, test } from '@playwright/test';
import { fetchRaw, pdpUrl, REF, setCookies, textOf } from '../helpers';

test('FONC-3 : en C1, le HTML streamé sans JS contient 257.47 € et « Votre prix client »', async ({ request }) => {
  const html = textOf((await fetchRaw(request, pdpUrl(), 'customerId=C1')).html);
  expect(html).toContain(`${REF.c1Price.toFixed(2)} €`);
  expect(html).toContain('Votre prix client');
});

test('FONC-11 : les 4 recommandations sont dans le HTML initial', async ({ request }) => {
  const html = (await fetchRaw(request, pdpUrl())).html;
  const codes = new Set([...html.matchAll(/href="\/fr\/produit\/[^"/]+\/([A-Z0-9]+)"/g)].map((m) => m[1]));
  codes.delete(REF.code);
  expect(codes.size).toBe(4);
});

test('FONC-12 : le <title> contient le nom du produit', async ({ request }) => {
  const html = (await fetchRaw(request, pdpUrl())).html;
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1] ?? '';
  expect(title).toContain(REF.name);
});

const CART_CASES = [
  { name: 'anonyme', cookie: '' },
  { name: 'anonyme + cartCount=3', cookie: 'cartCount=3' },
  { name: 'C1', cookie: 'customerId=C1' },
  { name: 'C1 + cartCount=3', cookie: 'customerId=C1; cartCount=3' },
];

for (const c of CART_CASES) {
  test(`FONC-13 : avant hydratation, le compteur affiche « Panier » sans nombre (${c.name})`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await setCookies(context, c.cookie);
    const page = await context.newPage();
    await page.goto(pdpUrl());
    const text = (await page.getByTestId('cart-count').textContent()) ?? '';
    expect(text.trim()).toBe('Panier');
    await context.close();
  });
}
