import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { REQUEST_ID_HEADER } from './requestId';

// requestId posé par le middleware (module 18, O1-6) : transmis au rendu dans un en-tête de requête
// (Next le porte par `x-middleware-request-<nom>` sur la réponse interne), toujours réécrit, et jamais
// renvoyé au navigateur dans un en-tête `x-request-id` (D3, cache public). Vrai faux backend du labo.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const PDP = 'http://localhost/fr/produit/coffret-coupe-moteur-pompe-1/G140804400';
const FORWARDED = `x-middleware-request-${REQUEST_ID_HEADER}`;

describe('middleware : x-request-id', () => {
  it('O1-6 : la PDP reçoit un UUID, pas la valeur du client', async () => {
    const res = await middleware(new NextRequest(PDP, { headers: { [REQUEST_ID_HEADER]: TEMOIN } }));
    const forwarded = res.headers.get(FORWARDED) ?? '';
    expect(forwarded).toMatch(UUID);
    expect(forwarded).not.toContain(TEMOIN);
  });

  it('O1-6 : la page introuvable (réécriture 404) reçoit aussi un UUID', async () => {
    const res = await middleware(new NextRequest('http://localhost/fr/produit/x/INCONNU1'));
    expect(res.status).toBe(404);
    expect(res.headers.get(FORWARDED) ?? '').toMatch(UUID);
  });

  it('O1-6 : aucun en-tête x-request-id dans la réponse (D3)', async () => {
    const res = await middleware(new NextRequest(PDP, { headers: { [REQUEST_ID_HEADER]: TEMOIN } }));
    expect(res.headers.get(REQUEST_ID_HEADER)).toBeNull();
  });
});
