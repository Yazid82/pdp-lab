import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

// Logs de la server action (module 18, O1-7, O1-8) : une ligne par appel, des identifiants seulement.
// cookies() et headers() de Next n'existent qu'en requête : remplacés par des magasins en mémoire.
// lib/backend reste réel, sauf `product`, qui lève quand `failWith` est posé (panne simulée, comme R3
// de app/api/health/route.test.ts). actions.test.ts n'est pas modifié.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const REQUEST_ID = '3f2c8a4e-1b6d-4c3a-9e2f-7a1b2c3d4e5f';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const jar = new Map<string, string>();
const requestHeaders = new Map<string, string>();
let failWith: Error | null = null;

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => {
      jar.set(name, value);
    },
  }),
  headers: async () => ({
    get: (name: string) => requestHeaders.get(name.toLowerCase()) ?? null,
  }),
}));

vi.mock('@/lib/backend', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/backend')>();
  return {
    ...real,
    backend: {
      ...real.backend,
      product: async (code: string) => {
        if (failWith) throw failWith;
        return real.backend.product(code);
      },
    },
  };
});

const { addToCart } = await import('./actions');

let stdout: MockInstance<typeof process.stdout.write>;
let stderr: MockInstance<typeof process.stderr.write>;

beforeEach(() => {
  jar.clear();
  requestHeaders.clear();
  requestHeaders.set('x-request-id', REQUEST_ID);
  failWith = null;
  stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Parsed = Record<string, unknown>;
const outLines = (): string[] => stdout.mock.calls.map((call) => String(call[0]));
const errLines = (): string[] => stderr.mock.calls.map((call) => String(call[0]));
const actionLines = (): Parsed[] =>
  [...outLines(), ...errLines()]
    .map((text): Parsed => JSON.parse(text))
    .filter((line) => line.event === 'action.add_to_cart');

describe('addToCart : une ligne de log par appel (O1-7)', () => {
  it('ok → outcome ok, code, durée, requestId de l’en-tête', async () => {
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 2 });
    const lines = actionLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: 'info', outcome: 'ok', code: 'G140804400', requestId: REQUEST_ID });
    expect(lines[0].durationMs).toEqual(expect.any(Number));
    expect(lines[0].durationMs as number).toBeGreaterThanOrEqual(0);
  });

  it('validation → outcome validation, sans code (entrée invalide)', async () => {
    await addToCart({ code: TEMOIN, qty: 0 });
    const lines = actionLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: 'info', outcome: 'validation', requestId: REQUEST_ID });
    expect(lines[0]).not.toHaveProperty('code');
    expect([...outLines(), ...errLines()].join('')).not.toContain(TEMOIN);
  });

  it('produit inconnu → outcome not_found, avec le code', async () => {
    expect(await addToCart({ code: 'INCONNU1', qty: 1 })).toEqual({ ok: false, error: 'NOT_FOUND' });
    const lines = actionLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ level: 'info', outcome: 'not_found', code: 'INCONNU1' });
  });

  it('sans en-tête x-request-id → un UUID généré', async () => {
    requestHeaders.clear();
    await addToCart({ code: 'G140804400', qty: 1 });
    const lines = actionLines();
    expect(lines).toHaveLength(1);
    expect(lines[0].requestId).toMatch(UUID);
  });
});

describe('addToCart : panne avec valeur témoin (O1-8)', () => {
  beforeEach(() => {
    failWith = new Error(TEMOIN);
    jar.set('customerId', TEMOIN);
    jar.set('cart_count', TEMOIN);
  });

  it('la réponse reste NOT_FOUND, sans détail (ACT-4)', async () => {
    expect(await addToCart({ code: 'G140804400', qty: 1 })).toEqual({ ok: false, error: 'NOT_FOUND' });
  });

  it('une ligne error : outcome error, errorName Error, sur stderr', async () => {
    await addToCart({ code: 'G140804400', qty: 1 });
    const lines = errLines().map((text): Parsed => JSON.parse(text));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 'error',
      event: 'action.add_to_cart',
      outcome: 'error',
      errorName: 'Error',
      code: 'G140804400',
      requestId: REQUEST_ID,
    });
  });

  it('aucune sortie ne contient la valeur témoin (message, customerId, cart_count)', async () => {
    await addToCart({ code: 'G140804400', qty: 1 });
    const output = [...outLines(), ...errLines()].join('');
    expect(output).not.toBe('');
    expect(output).not.toContain(TEMOIN);
  });
});
