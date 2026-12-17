import { describe, expect, it, vi } from 'vitest';
import { checkHealth, parseProbe, type HealthDeps } from './health';

// Route de santé (module 17, P2) : logique pure, dépendances injectées. Les échecs sont simulés par
// les dépendances (exception, délai dépassé, donnée absente), pas par le domaine.

const SECRET = 'boom-detail-interne-42';

function deps(over: Partial<HealthDeps> = {}): HealthDeps {
  return {
    product: vi.fn(async () => ({ code: 'G140804400' })),
    translations: async () => ({ 'product.shipping.free': 'Livraison offerte' }),
    catalogSize: async () => 20,
    buildId: async () => 'B1',
    timeoutMs: 50,
    ...over,
  };
}

const allOk = { backend: 'ok', translations: 'ok', catalog: 'ok' } as const;

describe('checkHealth : vivacité (P2-1)', () => {
  it('H1 : live → 200 {status ok, buildId}, sans appel au backend', async () => {
    const d = deps();
    expect(await checkHealth('live', d)).toEqual({ httpStatus: 200, body: { status: 'ok', buildId: 'B1' } });
    expect(d.product).not.toHaveBeenCalled();
  });
});

describe('checkHealth : disponibilité (P2-2, P2-3)', () => {
  it('H2 : tout va bien → 200 avec les trois vérifications ok', async () => {
    expect(await checkHealth('ready', deps())).toEqual({
      httpStatus: 200,
      body: { status: 'ok', buildId: 'B1', checks: allOk },
    });
  });

  it('H3 : backend en exception → 503, backend ko, sans le message d’erreur', async () => {
    const result = await checkHealth('ready', deps({ product: async () => { throw new Error(SECRET); } }));
    expect(result).toEqual({
      httpStatus: 503,
      body: { status: 'ko', buildId: 'B1', checks: { ...allOk, backend: 'ko' } },
    });
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });

  it('H4 : backend qui ne répond pas → délai dépassé, 503, backend ko', async () => {
    const result = await checkHealth('ready', deps({ product: () => new Promise(() => {}), timeoutMs: 20 }));
    expect(result).toEqual({
      httpStatus: 503,
      body: { status: 'ko', buildId: 'B1', checks: { ...allOk, backend: 'ko' } },
    });
  });

  it('H5 : produit connu introuvable (null) → 503, backend ko', async () => {
    const result = await checkHealth('ready', deps({ product: async () => null }));
    expect(result.httpStatus).toBe(503);
    expect(result.body.checks).toEqual({ ...allOk, backend: 'ko' });
  });

  it('H6 : clé product.shipping.free absente → 503, translations ko', async () => {
    const result = await checkHealth('ready', deps({ translations: async () => ({ 'common.home': 'Accueil' }) }));
    expect(result.httpStatus).toBe(503);
    expect(result.body.checks).toEqual({ ...allOk, translations: 'ko' });
  });

  it('H7 : catalogue vide → 503, catalog ko', async () => {
    const result = await checkHealth('ready', deps({ catalogSize: async () => 0 }));
    expect(result.httpStatus).toBe(503);
    expect(result.body.checks).toEqual({ ...allOk, catalog: 'ko' });
  });
});

describe('checkHealth : vérifications en parallèle', () => {
  it('H10 : trois vérifications de 100 ms → environ 100 ms, pas 300', async () => {
    const slow = <T,>(value: T) => () => new Promise<T>((resolve) => setTimeout(() => resolve(value), 100));
    const d = deps({
      product: slow({ code: 'G140804400' }),
      translations: slow({ 'product.shipping.free': 'Livraison offerte' }),
      catalogSize: slow(20),
      timeoutMs: 1000,
    });
    const start = performance.now();
    const result = await checkHealth('ready', d);
    const elapsed = performance.now() - start;
    expect(result.httpStatus).toBe(200);
    expect(elapsed).toBeLessThan(200); // en série : ≥ 300 ms
  });
});

describe('checkHealth : buildId (P2-5)', () => {
  it('H8 : BUILD_ID illisible → "unknown", et la sonde répond quand même', async () => {
    const result = await checkHealth('live', deps({ buildId: async () => { throw new Error(SECRET); } }));
    expect(result).toEqual({ httpStatus: 200, body: { status: 'ok', buildId: 'unknown' } });
  });
});

describe('parseProbe (P2-7)', () => {
  it.each([
    ['probe=live', 'live'],
    ['', 'ready'],
    ['probe=ready', 'ready'],
    ['probe=LIVE', 'ready'],
    ['probe=', 'ready'],
    ['probe=autre', 'ready'],
  ])('H9 : « %s » → %s', (query, expected) => {
    expect(parseProbe(new URLSearchParams(query))).toBe(expected);
  });
});
