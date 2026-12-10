import { expect, test } from '@playwright/test';
import { collectHydrationErrors, pdpUrl, setCookies, waitReady } from './helpers';

const CASES = [
  { name: 'anonyme', cookie: '' },
  { name: 'anonyme + cartCount=3', cookie: 'cartCount=3' },
  { name: 'C1', cookie: 'customerId=C1' },
  { name: 'C1 + cartCount=3', cookie: 'customerId=C1; cartCount=3' },
];

for (const c of CASES) {
  test(`FONC-14 : aucune erreur d’hydratation (${c.name})`, async ({ page, context }) => {
    await setCookies(context, c.cookie);
    const errors = collectHydrationErrors(page);
    await page.goto(pdpUrl());
    await waitReady(page);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}
