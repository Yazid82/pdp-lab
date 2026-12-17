// Route de santé (module 17, P2) sur le vrai serveur : 200, Cache-Control no-store, aucun Set-Cookie,
// en anonyme comme en connecté. Elle est hors du matcher du middleware (P2-6).
import { expect, test } from '@playwright/test';
import { BASE, fetchRaw } from '../e2e/helpers';

const HEALTH = new URL('/api/health', BASE).toString();

const VISITORS = [
  { name: 'anonyme', cookie: '' },
  { name: 'C1', cookie: 'customerId=C1' },
];

for (const v of VISITORS) {
  for (const probe of ['', '?probe=live']) {
    test(`SANTE : /api/health${probe} → 200, no-store, aucun Set-Cookie (${v.name})`, async ({ request }) => {
      const res = await fetchRaw(request, `${HEALTH}${probe}`, v.cookie);
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['set-cookie']).toBeUndefined();
      expect(JSON.parse(res.html)).toMatchObject({ status: 'ok', buildId: expect.any(String) });
    });
  }
}
