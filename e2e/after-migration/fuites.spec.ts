// Rouges sur l'ancienne page par construction : ils deviennent verts avec la migration.
import { expect, test, type Page } from '@playwright/test';
import { addToCart, eventsOf, fetchRaw, pdpUrl, setCookies, waitReady } from '../helpers';

const HTML_LEAKS = ['sk_live_', 'supplierCost', 'erpPayload', 'margin"', 'userIp'];
const NETWORK_LEAKS = ['supplierCost', 'erpPayload', 'sk_live_'];

for (const cookie of ['', 'customerId=C1']) {
  test(`SEC-1 : le HTML ne contient aucune fuite (${cookie || 'anonyme'})`, async ({ request }) => {
    const html = (await fetchRaw(request, pdpUrl(), cookie)).html;
    for (const leak of HTML_LEAKS) expect(html, leak).not.toContain(leak);
  });
}

/** Corps texte de toutes les réponses reçues par le navigateur. */
function collectBodies(page: Page): Promise<{ url: string; body: string }>[] {
  const bodies: Promise<{ url: string; body: string }>[] = [];
  page.on('response', (res) => {
    bodies.push(res.text().then((body) => ({ url: res.url(), body }), () => ({ url: res.url(), body: '' })));
  });
  return bodies;
}

test('SEC-2 : aucune réponse réseau (chargement + ajout au panier) ne contient de donnée interne', async ({ page }) => {
  const bodies = collectBodies(page);
  await page.goto(pdpUrl());
  await waitReady(page);
  await addToCart(page, '1');
  await expect.poll(async () => (await eventsOf(page, 'add_to_cart')).length).toBe(1);
  await page.waitForLoadState('networkidle');
  for (const { url, body } of await Promise.all(bodies)) {
    for (const leak of NETWORK_LEAKS) expect(body, `${leak} dans ${url}`).not.toContain(leak);
  }
});

test('SEC-4 : le compte client (ACC-) n’est jamais envoyé au client', async ({ request, page, context }) => {
  const raw = await fetchRaw(request, pdpUrl(), 'customerId=C1');
  expect(raw.html).not.toContain('ACC-');

  await setCookies(context, 'customerId=C1');
  const bodies = collectBodies(page);
  await page.goto(pdpUrl());
  await waitReady(page);
  await page.waitForLoadState('networkidle');
  for (const { url, body } of await Promise.all(bodies)) expect(body, `ACC- dans ${url}`).not.toContain('ACC-');
});
