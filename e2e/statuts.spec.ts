import { expect, test } from '@playwright/test';
import { BASE, fetchRaw, pdpUrl, REF } from './helpers';

test('STAT-1 : la PDP du produit de référence répond 200', async ({ request }) => {
  const res = await fetchRaw(request, pdpUrl());
  expect(res.status).toBe(200);
});

// STAT-5 : sur la nouvelle URL, ces deux filets vérifient que le vrai code HTTP est renvoyé.
test('STAT-2 / STAT-5 : un code inconnu répond 404 avec « Produit introuvable »', async ({ request }) => {
  const res = await fetchRaw(request, `${BASE}/x/NOPE`);
  expect(res.status).toBe(404);
  expect(res.html).toMatch(/<h1[^>]*>Produit introuvable<\/h1>/);
});

test('STAT-3 / STAT-5 : un mauvais slug redirige (302 ou 307) vers le slug canonique', async ({ request }) => {
  const res = await fetchRaw(request, `${BASE}/x/${REF.code}`);
  expect([302, 307]).toContain(res.status);
  const location = res.headers['location'];
  expect(location, 'en-tête Location').toBeTruthy();
  expect(new URL(location, BASE).pathname).toBe(new URL(pdpUrl()).pathname);
});

test('STAT-4 : un code hors schéma répond 404', async ({ request }) => {
  const res = await fetchRaw(request, `${BASE}/x/%3Cscript%3E`);
  expect(res.status).toBe(404);
});
