// Rouges sur l'ancienne page par construction : ils deviennent verts avec la migration.
import { expect, test } from '@playwright/test';
import { cartCount, fetchRaw, pdpUrl, setCookies, textOf, waitHydrated } from '../helpers';

const PUBLIC_CC = 'public, s-maxage=3600, stale-while-revalidate=3600';

test('CACHE-4 : anonyme avec cartCount=3, réponse public sans (3), compteur à 3 après hydratation', async ({ request, page, context }) => {
  const res = await fetchRaw(request, pdpUrl(), 'cartCount=3');
  expect(res.headers['cache-control']).toBe(PUBLIC_CC);
  const html = textOf(res.html);
  expect(html).not.toContain('Panier (3)');
  const counter = html.match(/<(\w+)[^>]*data-testid="cart-count"[^>]*>([\s\S]*?)<\/\1>/)?.[2] ?? '';
  expect(counter).not.toMatch(/\d/);

  await setCookies(context, 'cartCount=3');
  await page.goto(pdpUrl());
  await waitHydrated(page);
  await expect.poll(() => cartCount(page)).toBe(3);
});

test('CACHE-6 : une réponse public ne contient aucune donnée propre au visiteur', async ({ request }) => {
  const ua = 'pdp-filet-ua-7f3a91';
  const ip = '203.0.113.77';
  const res = await fetchRaw(request, pdpUrl(), '', { 'user-agent': ua, 'x-forwarded-for': ip });
  expect(res.headers['cache-control']).toBe(PUBLIC_CC);
  for (const marker of [ua, ip, 'userIp', 'userAgent', '"history"', 'Garage Martin', 'Usine Durand']) {
    expect(res.html, marker).not.toContain(marker);
  }
});
