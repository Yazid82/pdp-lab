// Livraison offerte sur la PDP [PO, 2026-12-15], en anonyme et en connecté. Produit G140804408 :
// 119,99 € HT en public (≥ 100 € → offerte), 98,39 € HT pour C1 (il reste 1,61 €). Le même produit
// donne deux messages : le message suit bien le prix du visiteur.
// Les outils viennent des filets (e2e/helpers.ts, non modifié).
import { expect, test, type Page } from '@playwright/test';
import { collectHydrationErrors, fetchRaw, pdpUrl, setCookies, textOf, waitReady } from '../e2e/helpers';

const PRODUCT = { code: 'G140804408', slug: 'coffret-poign-e-lame-lame-9' } as const;
const url = pdpUrl(PRODUCT.slug, PRODUCT.code);
const notice = (page: Page) => page.getByRole('main').getByRole('status');

test('LIVRAISON-1 : anonyme, 119,99 € → « Livraison offerte », dès le HTML serveur', async ({ page, request }) => {
  const raw = await fetchRaw(request, url);
  expect(raw.status).toBe(200);
  expect(textOf(raw.html)).toContain('Livraison offerte');

  const hydrationErrors = collectHydrationErrors(page);
  await page.goto(url);
  await waitReady(page);
  await expect(notice(page)).toHaveText('Livraison offerte');
  expect(hydrationErrors).toEqual([]);
});

test('LIVRAISON-2 : connecté C1, 98,39 € → reste 1,61 €, puis offerte avec la quantité 2', async ({ page, context }) => {
  await setCookies(context, 'customerId=C1');
  const hydrationErrors = collectHydrationErrors(page);
  await page.goto(url);
  await waitReady(page);
  await expect(notice(page)).toHaveText('Plus que 1,61\u00a0€ HT pour la livraison offerte');
  await page.getByLabel('Quantité').fill('2');
  await expect(notice(page)).toHaveText('Livraison offerte');
  expect(hydrationErrors).toEqual([]);
});
