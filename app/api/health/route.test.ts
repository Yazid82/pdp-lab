import { afterEach, describe, expect, it, vi } from 'vitest';

// Route de santé (module 17, P2-4, P2-6) branchée sur les vraies dépendances (faux backend du labo).
// R3 remplace seulement lib/backend pour simuler une panne.

const BASE = 'http://localhost/api/health';

afterEach(() => {
  vi.doUnmock('@/lib/backend');
  vi.resetModules();
});

describe('GET /api/health', () => {
  it('R1 (P2-1, P2-4, P2-6) : ?probe=live → 200, no-store, aucun cookie posé', async () => {
    const { GET } = await import('./route');
    const res = await GET(new Request(`${BASE}?probe=live`));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(await res.json()).toEqual({ status: 'ok', buildId: expect.any(String) });
  });

  it('R2 (P2-2, P2-4) : disponibilité → 200, no-store, trois vérifications ok', async () => {
    const { GET } = await import('./route');
    const res = await GET(new Request(BASE));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({
      status: 'ok',
      buildId: expect.any(String),
      checks: { backend: 'ok', translations: 'ok', catalog: 'ok' },
    });
  });

  it('R3 (P2-3, P2-4) : backend en panne → 503, no-store, sans détail', async () => {
    vi.resetModules();
    vi.doMock('@/lib/backend', async (importOriginal) => {
      const real = await importOriginal<typeof import('@/lib/backend')>();
      return {
        ...real,
        backend: { ...real.backend, product: async () => { throw new Error('panne-interne-42'); } },
      };
    });
    const { GET } = await import('./route');
    const res = await GET(new Request(BASE));
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const text = await res.text();
    expect(JSON.parse(text).checks.backend).toBe('ko');
    expect(text).not.toContain('panne-interne-42');
  });
});
