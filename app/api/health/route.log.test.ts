import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

// Log de la route de santé (module 18, O1-10) : une ligne health.ko en 503, rien en 200.
// Comme R3 de route.test.ts, seul lib/backend est remplacé pour simuler la panne.
const TEMOIN = 'TEMOIN-OBS-7f3a';
const BASE = 'http://localhost/api/health';

let stdout: MockInstance<typeof process.stdout.write>;
let stderr: MockInstance<typeof process.stderr.write>;

beforeEach(() => {
  stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
  stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.doUnmock('@/lib/backend');
  vi.resetModules();
  vi.restoreAllMocks();
});

const all = (): string[] => [...stdout.mock.calls, ...stderr.mock.calls].map((call) => String(call[0]));

describe('GET /api/health : log', () => {
  it('O1-10 : backend en panne → une ligne health.ko sur stderr, sans le message', async () => {
    vi.resetModules();
    vi.doMock('@/lib/backend', async (importOriginal) => {
      const real = await importOriginal<typeof import('@/lib/backend')>();
      return {
        ...real,
        backend: { ...real.backend, product: async () => { throw new Error(TEMOIN); } },
      };
    });
    const { GET } = await import('./route');
    const res = await GET(new Request(BASE));
    expect(res.status).toBe(503);
    const lines = stderr.mock.calls.map((call) => String(call[0]));
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toMatchObject({ level: 'error', event: 'health.ko', failedChecks: ['backend'] });
    expect(JSON.parse(lines[0]).requestId).toEqual(expect.any(String));
    expect(all().join('')).not.toContain(TEMOIN);
  });

  it('O1-10 : tout va bien → aucune ligne', async () => {
    const { GET } = await import('./route');
    const res = await GET(new Request(BASE));
    expect(res.status).toBe(200);
    expect(all()).toEqual([]);
  });
});
