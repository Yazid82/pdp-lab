import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { errorName, formatLogLine, log, type LogLine } from './logger';

// Logger JSON (module 18, O1-1 à O1-4) : des identifiants, jamais de contenu (D2).
// La valeur témoin ne doit apparaître dans aucune sortie.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const NOW = new Date('2026-12-18T10:00:00.000Z');
const REQUEST_ID = '3f2c8a4e-1b6d-4c3a-9e2f-7a1b2c3d4e5f';

let stdout: MockInstance<typeof process.stdout.write>;
let stderr: MockInstance<typeof process.stderr.write>;

beforeEach(() => {
  stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Ligne JSON sur une seule ligne, vérifiée avant d'être lue (un échec reste une assertion). */
function parseLine(text: string): Record<string, unknown> {
  expect(text).toMatch(/^\{[^\n]*\}$/);
  return JSON.parse(text);
}

const written = (spy: MockInstance<typeof process.stdout.write>): string[] => spy.mock.calls.map((call) => String(call[0]));

describe('formatLogLine', () => {
  it('O1-1 : une ligne JSON avec ts, level, event, requestId et les champs fournis', () => {
    const text = formatLogLine(
      {
        level: 'info',
        event: 'action.add_to_cart',
        requestId: REQUEST_ID,
        durationMs: 142,
        outcome: 'ok',
        code: 'G140804400',
      },
      NOW,
    );
    expect(text).not.toContain('\n');
    expect(parseLine(text)).toEqual({
      ts: '2026-12-18T10:00:00.000Z',
      level: 'info',
      event: 'action.add_to_cart',
      requestId: REQUEST_ID,
      durationMs: 142,
      outcome: 'ok',
      code: 'G140804400',
    });
  });

  it('O1-1 : champs d’erreur (routeType, routePath, digest, errorName, failedChecks)', () => {
    const text = formatLogLine(
      {
        level: 'error',
        event: 'request.error',
        requestId: REQUEST_ID,
        routeType: 'render',
        routePath: '/fr/produit/[slug]/[code]',
        digest: '1234567890',
        errorName: 'TypeError',
        failedChecks: ['backend'],
      },
      NOW,
    );
    expect(parseLine(text)).toMatchObject({
      routeType: 'render',
      routePath: '/fr/produit/[slug]/[code]',
      digest: '1234567890',
      errorName: 'TypeError',
      failedChecks: ['backend'],
    });
  });

  it('O1-2 : une clé hors liste blanche (passée par un cast) n’apparaît pas', () => {
    const smuggled = {
      level: 'error',
      event: 'request.error',
      requestId: REQUEST_ID,
      message: TEMOIN,
      stack: `Error: ${TEMOIN}\n    at x`,
      customerId: TEMOIN,
      authenticated: true, // champ retiré (D2 modifiée) : refusé même bien formé
      headers: { cookie: `customerId=${TEMOIN}` },
      cookie: TEMOIN,
      product: { name: TEMOIN, basePrice: 12.5 },
    } as unknown as LogLine;
    const text = formatLogLine(smuggled, NOW);
    expect(text).not.toContain(TEMOIN);
    expect(Object.keys(parseLine(text)).sort()).toEqual(['event', 'level', 'requestId', 'ts']);
  });

  it('O1-2 : un champ autorisé mal formé est écarté', () => {
    const text = formatLogLine(
      {
        level: 'error',
        event: 'request.error',
        requestId: REQUEST_ID,
        code: TEMOIN,
        routePath: `/fr/produit/x/G1?q=${TEMOIN}`,
        digest: `${TEMOIN} ${TEMOIN}`,
        errorName: `Error: ${TEMOIN}`,
        durationMs: Number.NaN,
        failedChecks: [TEMOIN] as unknown as LogLine['failedChecks'],
        outcome: TEMOIN as unknown as LogLine['outcome'],
        routeType: TEMOIN as unknown as LogLine['routeType'],
        // Champ interdit glissé par un cast, avec la valeur témoin.
        ...({ email: TEMOIN } as unknown as Partial<LogLine>),
      },
      NOW,
    );
    expect(text).not.toContain(TEMOIN);
    expect(Object.keys(parseLine(text)).sort()).toEqual(['event', 'level', 'requestId', 'ts']);
  });

  it('O1-2 : un requestId, un event ou un level mal formés sont remplacés, jamais recopiés', () => {
    const text = formatLogLine(
      {
        level: TEMOIN,
        event: TEMOIN,
        requestId: TEMOIN,
      } as unknown as LogLine,
      NOW,
    );
    expect(text).not.toContain(TEMOIN);
    expect(Object.keys(parseLine(text)).sort()).toEqual(['event', 'level', 'requestId', 'ts']);
  });
});

describe('log', () => {
  it('O1-3 : info → une ligne terminée par \\n sur stdout, rien sur stderr', () => {
    log({ level: 'info', event: 'action.add_to_cart', requestId: REQUEST_ID, outcome: 'ok' });
    const lines = written(stdout);
    expect(lines).toHaveLength(1);
    expect(lines[0].endsWith('\n')).toBe(true);
    expect(lines[0].slice(0, -1)).not.toContain('\n');
    expect(parseLine(lines[0].slice(0, -1))).toMatchObject({ event: 'action.add_to_cart', outcome: 'ok' });
    expect(written(stderr)).toEqual([]);
  });

  it('O1-3 : error → une ligne sur stderr, rien sur stdout', () => {
    log({ level: 'error', event: 'health.ko', requestId: REQUEST_ID, failedChecks: ['backend'] });
    const lines = written(stderr);
    expect(lines).toHaveLength(1);
    expect(parseLine(lines[0].slice(0, -1))).toMatchObject({ level: 'error', event: 'health.ko' });
    expect(written(stdout)).toEqual([]);
  });
});

describe('errorName', () => {
  it('O1-4 : nom d’une Error, jamais son message', () => {
    expect(errorName(new TypeError(TEMOIN))).toBe('TypeError');
    expect(errorName(new Error(TEMOIN))).toBe('Error');
  });

  it('O1-4 : nom qui n’est pas un identifiant → Error', () => {
    const error = new Error('x');
    error.name = TEMOIN;
    expect(errorName(error)).toBe('Error');
  });

  it('O1-4 : valeur qui n’est pas une Error → NonError', () => {
    expect(errorName(TEMOIN)).toBe('NonError');
    expect(errorName({ message: TEMOIN })).toBe('NonError');
    expect(errorName(undefined)).toBe('NonError');
  });
});
