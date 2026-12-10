import { expect, test } from '@playwright/test';
import { fetchRaw, OUT_OF_STOCK, pdpUrl, REF, setCookies, textOf, waitHydrated, waitReady } from './helpers';

test('FONC-1 : le HTML sans JS contient le h1 et la référence', async ({ request }) => {
  const html = textOf((await fetchRaw(request, pdpUrl())).html);
  expect(html).toMatch(new RegExp(`<h1[^>]*>${REF.name}</h1>`));
  expect(html).toContain(`Réf. ${REF.code}`);
});

test('FONC-2 : en anonyme, le HTML sans JS contient le prix public', async ({ request }) => {
  const html = textOf((await fetchRaw(request, pdpUrl())).html);
  expect(html).toContain(`${REF.publicPrice.toFixed(2)} €`);
});

test('FONC-4 : en C1, le prix affiché après hydratation est 257.47', async ({ page, context }) => {
  await setCookies(context, 'customerId=C1');
  await page.goto(pdpUrl());
  await expect(page.getByTestId('price')).toContainText(REF.c1Price.toFixed(2));
});

test.describe('FONC-5 : libellé de stock', () => {
  test('en stock (27) pour le produit de référence', async ({ page }) => {
    await page.goto(pdpUrl());
    await expect(page.getByText(`En stock (${REF.stock})`)).toBeVisible();
  });

  test('« Rupture » pour G140804413', async ({ page }) => {
    await page.goto(pdpUrl(OUT_OF_STOCK.slug, OUT_OF_STOCK.code));
    await expect(page.getByText('Rupture', { exact: true })).toBeVisible();
  });
});

test('FONC-7 : 6 vignettes, un clic remplace l’image principale', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitHydrated(page);
  const thumbs = page.getByTestId('gallery-thumb');
  await expect(thumbs).toHaveCount(6);
  // Image principale = la seule image nommée « Vue n » (les vignettes ont alt="").
  const main = page.getByRole('img', { name: /^Vue \d+$/ });
  await expect(main).toHaveAccessibleName('Vue 1');
  for (const k of [3, 5, 0]) {
    await thumbs.nth(k).click();
    await expect(main).toHaveAccessibleName(`Vue ${k + 1}`);
  }
});

test('FONC-8 : méga-menu 8 × 5 liens, footer 6 × 4 liens', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitHydrated(page);
  await page.getByRole('button', { name: 'Produits ▾' }).click();
  // Méga-menu = la navigation du header ; une colonne = une liste de liens.
  const columns = page.getByRole('banner').getByRole('navigation').getByRole('list');
  await expect(columns).toHaveCount(8);
  for (let i = 0; i < 8; i++) await expect(columns.nth(i).getByRole('link')).toHaveCount(5);

  const footer = page.getByRole('contentinfo');
  const footerColumns = footer.getByRole('list');
  await expect(footerColumns).toHaveCount(6);
  for (let i = 0; i < 6; i++) await expect(footerColumns.nth(i).getByRole('link')).toHaveCount(4);
  await expect(footer.getByText('Mentions légales')).toBeVisible();
});

test.describe('FONC-9 : header connecté / anonyme', () => {
  test('C1 : « Bonjour Garage Martin » et lien de déconnexion', async ({ page, context }) => {
    await setCookies(context, 'customerId=C1');
    await page.goto(pdpUrl());
    await expect(page.getByRole('banner').getByText('Bonjour Garage Martin')).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Se déconnecter' })).toBeVisible();
  });

  test('anonyme : lien « Se connecter (client test) »', async ({ page }) => {
    await page.goto(pdpUrl());
    await expect(page.getByRole('banner').getByRole('link', { name: 'Se connecter (client test)' })).toBeVisible();
    await expect(page.getByRole('banner').getByText('Bonjour')).toHaveCount(0);
  });
});

test('FONC-10 : 4 recommandations avec des liens vers /fr/produit/<slug>/<code>', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitReady(page);
  const links = page.getByTestId('recommendations').getByRole('link');
  await expect(links).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    await expect(links.nth(i)).toBeVisible();
    await expect(links.nth(i)).toHaveAttribute('href', /^\/fr\/produit\/[^/]+\/[A-Z0-9]+$/);
  }
});
