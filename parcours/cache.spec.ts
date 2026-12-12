// Cache-Control des réponses non 200 de la PDP (docs/audit-tests.md, R16 ; décision du 2026-12-11) :
// 404 en no-store, redirection de slug en public, s-maxage=60, en anonyme comme en connecté.
import { expect, test } from '@playwright/test';
import { BASE, fetchRaw, pdpUrl, REF } from '../e2e/helpers';

const VISITORS = [
  { name: 'anonyme', cookie: '' },
  { name: 'C1', cookie: 'customerId=C1' },
];

for (const v of VISITORS) {
  test(`CACHE-404 : produit inconnu et code hors schéma en no-store (${v.name})`, async ({ request }) => {
    for (const path of ['/x/NOPE', '/x/%3Cscript%3E']) {
      const res = await fetchRaw(request, `${BASE}${path}`, v.cookie);
      expect(res.status, path).toBe(404);
      expect(res.headers['cache-control'], path).toBe('no-store');
    }
  });

  test(`CACHE-REDIRECT : mauvais slug en 307, public, s-maxage=60 (${v.name})`, async ({ request }) => {
    const res = await fetchRaw(request, `${BASE}/x/${REF.code}`, v.cookie);
    expect(res.status).toBe(307);
    expect(res.headers['cache-control']).toBe('public, s-maxage=60');
    expect(new URL(res.headers['location'], BASE).pathname).toBe(new URL(pdpUrl()).pathname);
  });
}
