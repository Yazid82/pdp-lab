import { expect, test } from '@playwright/test';
import { addToCart, cartCount, eventsOf, failPosts, pdpUrl, REF, waitHydrated, waitReady } from './helpers';

test('FONC-6 : ajouter 2 fait passer le compteur de N à N+2, et il persiste', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitReady(page);
  const before = await cartCount(page);

  await addToCart(page, '2');
  await expect.poll(() => cartCount(page)).toBe(before + 2);

  await page.reload();
  await waitHydrated(page);
  await expect.poll(() => cartCount(page)).toBe(before + 2);
});

test.describe('TRACK-3 : add_to_cart', () => {
  test('envoyé avec {code, qty} après un ajout réussi', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    await addToCart(page, '2');
    await expect.poll(() => eventsOf(page, 'add_to_cart')).toEqual([
      expect.objectContaining({ event: 'add_to_cart', code: REF.code, qty: 2 }),
    ]);
  });

  test('pas envoyé si l’ajout échoue', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    const before = await cartCount(page);
    await failPosts(page);
    await addToCart(page, '2');
    await page.waitForTimeout(1500);
    expect(await eventsOf(page, 'add_to_cart')).toEqual([]);
    expect(await cartCount(page)).toBe(before);
  });
});
