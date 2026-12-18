import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { logRequestError } from './requestError';

// onRequestError (module 18, O1-9) : une ligne request.error sur stderr, avec des identifiants
// seulement. Message, pile, cookie et query du chemin portent la valeur témoin.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const REQUEST_ID = '3f2c8a4e-1b6d-4c3a-9e2f-7a1b2c3d4e5f';

let stdout: MockInstance<typeof process.stdout.write>;
let stderr: MockInstance<typeof process.stderr.write>;

beforeEach(() => {
  stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const all = (): string => [...stdout.mock.calls, ...stderr.mock.calls].map((call) => String(call[0])).join('');

function failure(): Error & { digest: string } {
  const error = new TypeError(TEMOIN) as TypeError & { digest: string };
  error.stack = `TypeError: ${TEMOIN}\n    at toProductView (${TEMOIN}.ts:1:1)`;
  error.digest = '2984751263';
  return error;
}

const request = {
  path: `/fr/produit/perceuse/G140804400?email=${TEMOIN}`,
  method: 'GET',
  headers: { cookie: `customerId=${TEMOIN}; cart_count=${TEMOIN}`, 'x-request-id': REQUEST_ID, 'user-agent': TEMOIN },
};

const context = {
  routerKind: 'App Router',
  routePath: '/fr/produit/[slug]/[code]',
  routeType: 'render',
  revalidateReason: undefined,
} as const;

describe('logRequestError', () => {
  it('O1-9 : une ligne request.error sur stderr, avec les identifiants de la requête', async () => {
    await logRequestError(failure(), request, context);
    const lines = stderr.mock.calls.map((call) => String(call[0]));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({
      level: 'error',
      event: 'request.error',
      requestId: REQUEST_ID,
      routeType: 'render',
      routePath: '/fr/produit/[slug]/[code]',
      digest: '2984751263',
      errorName: 'TypeError',
    });
  });

  it('O1-9 : ni message, ni pile, ni cookie, ni query, ni user-agent', async () => {
    await logRequestError(failure(), request, context);
    expect(all()).not.toBe('');
    expect(all()).not.toContain(TEMOIN);
  });

  it('O1-9 : instrumentation.onRequestError délègue (côté Node)', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    const { onRequestError } = await import('@/instrumentation');
    await onRequestError(failure(), request, { ...context, routeType: 'middleware' });
    const lines = stderr.mock.calls.map((call) => String(call[0]));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ event: 'request.error', routeType: 'middleware' });
    expect(all()).not.toContain(TEMOIN);
  });
});
