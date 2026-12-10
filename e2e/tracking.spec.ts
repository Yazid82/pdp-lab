import { expect, test } from '@playwright/test';
import { eventsOf, pdpUrl, REF, setCookies, waitHydrated, waitReady } from './helpers';

test('TRACK-1 : page_view avec {path} au chargement', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitHydrated(page);
  expect(await eventsOf(page, 'page_view')).toEqual([
    expect.objectContaining({ path: new URL(pdpUrl()).pathname }),
  ]);
});

const CASES = [
  { name: 'anonyme', cookie: '', price: REF.publicPrice },
  { name: 'C1', cookie: 'customerId=C1', price: REF.c1Price },
];

for (const c of CASES) {
  test(`TRACK-2 : product_loaded envoyé une seule fois (${c.name})`, async ({ page, context }) => {
    await setCookies(context, c.cookie);
    await page.goto(pdpUrl());
    await waitReady(page);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    expect(await eventsOf(page, 'product_loaded')).toEqual([
      expect.objectContaining({ code: REF.code, price: c.price }),
    ]);
  });
}
