// Rouges sur l'ancienne page par construction : ils deviennent verts avec la migration.
import { expect, test } from '@playwright/test';
import { addToCart, failPosts, pdpUrl, waitReady } from '../helpers';

test.describe('ACT-5 : erreurs de l’ajout au panier', () => {
  test('une quantité invalide affiche une erreur associée au champ (aria-describedby)', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    await addToCart(page, '0');
    const qty = page.getByLabel('Quantité');
    await expect(qty).toHaveAttribute('aria-describedby', /\S/);
    const ids = ((await qty.getAttribute('aria-describedby')) ?? '').split(/\s+/).filter(Boolean);
    const described = page.locator(ids.map((id) => `[id="${id}"]`).join(', ')).filter({ hasText: /\S/ });
    await expect(described.first()).toBeVisible();
  });

  test('un échec réseau affiche une erreur globale annoncée (aria-live)', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    await failPosts(page);
    await addToCart(page, '1');
    await expect(page.getByRole('main').locator('[aria-live]').filter({ hasText: /\S/ }).first()).toBeVisible();
  });
});
