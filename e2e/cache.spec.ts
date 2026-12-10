import { expect, test } from '@playwright/test';
import { fetchRaw, pdpUrl, PERSONALIZED_LABEL, PERSONALIZED_PRICES, REF, setCookies, textOf } from './helpers';

test('CACHE-1 : en anonyme, Cache-Control public, s-maxage=3600, stale-while-revalidate=3600', async ({ request }) => {
  const res = await fetchRaw(request, pdpUrl());
  expect(res.headers['cache-control']).toBe('public, s-maxage=3600, stale-while-revalidate=3600');
});

test('CACHE-2 : en C1, Cache-Control contient private et no-store', async ({ request }) => {
  const cc = (await fetchRaw(request, pdpUrl(), 'customerId=C1')).headers['cache-control'] ?? '';
  expect(cc).toContain('private');
  expect(cc).toContain('no-store');
});

// Les prix sont cherchés dans tout le HTML (scripts compris). Le libellé « Votre prix client » est
// cherché seulement dans le HTML rendu, sans les <script> : un dictionnaire de traductions sérialisé
// n'est pas un prix personnalisé [Décision, 2026-12-10].
test('CACHE-3 : une réponse public ne contient jamais de prix personnalisé', async ({ request }) => {
  const cookies = ['', 'cartCount=3', 'customerId=C1', 'customerId=C2', 'customerId=C1; cartCount=3'];
  let publicCount = 0;
  for (const cookie of cookies) {
    const res = await fetchRaw(request, pdpUrl(), cookie);
    if (!(res.headers['cache-control'] ?? '').includes('public')) continue;
    publicCount++;
    const html = textOf(res.html);
    const rendered = html.replace(/<script\b[\s\S]*?<\/script>/g, '');
    for (const price of PERSONALIZED_PRICES) expect(html, `cookie « ${cookie} »`).not.toContain(price);
    expect(rendered, `cookie « ${cookie} »`).not.toContain(PERSONALIZED_LABEL);
  }
  expect(publicCount, 'au moins la réponse anonyme est public').toBeGreaterThan(0);
});

test('CACHE-5 : C2 ne voit jamais le prix de C1', async ({ request, page, context }) => {
  const c1 = REF.c1Price.toFixed(2);
  const raw = await fetchRaw(request, pdpUrl(), 'customerId=C2');
  expect(raw.html).not.toContain(c1);

  await setCookies(context, 'customerId=C2');
  await page.goto(pdpUrl());
  await expect(page.getByTestId('price')).toContainText(REF.c2Price.toFixed(2));
  await page.waitForLoadState('networkidle');
  await expect(page.locator('body')).not.toContainText(c1);
  expect(await page.content()).not.toContain(c1);
});
