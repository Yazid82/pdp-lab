import { beforeEach, describe, expect, it, vi } from 'vitest';

// cookies() de Next n'existe qu'en requête : on le remplace par un magasin en mémoire. Le backend et
// le domaine restent réels [Conv].
const jar = new Map<string, string>();
const setCalls: { name: string; value: string; options: unknown }[] = [];
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string, options: unknown) => {
      setCalls.push({ name, value, options });
      jar.set(name, value);
    },
  }),
}));

const { addToCart } = await import('./actions');

beforeEach(() => {
  jar.clear();
  setCalls.length = 0;
});

describe('addToCart : validation (ACT-1)', () => {
  it.each([0, -5, 1.5, 1000, 'abc', undefined])('refuse la quantité %s', async (qty) => {
    const result = await addToCart({ code: 'G140804400', qty });
    expect(result).toEqual({ ok: false, error: 'VALIDATION', fieldErrors: { qty: expect.any(String) } });
    expect(setCalls).toEqual([]);
  });

  it('renvoie les messages traduits (clés cart.error.*, L16)', async () => {
    const translations = (await import('@/data/translations-fr.json')).default as Record<string, string>;
    expect(await addToCart({ code: '<script>', qty: 0 })).toEqual({
      ok: false,
      error: 'VALIDATION',
      fieldErrors: { qty: translations['cart.error.qty'], code: translations['cart.error.code'] },
    });
  });

  it('refuse une entrée qui n’est pas un objet', async () => {
    const result = await addToCart('nope');
    expect(result).toMatchObject({ ok: false, error: 'VALIDATION' });
  });
});

describe('addToCart : produit (ACT-2)', () => {
  it('renvoie NOT_FOUND pour un code inconnu', async () => {
    expect(await addToCart({ code: 'NOPE', qty: 1 })).toEqual({ ok: false, error: 'NOT_FOUND' });
    expect(setCalls).toEqual([]);
  });

  it('renvoie VALIDATION avec fieldErrors.code pour un code hors schéma', async () => {
    const result = await addToCart({ code: '<script>', qty: 1 });
    expect(result).toEqual({ ok: false, error: 'VALIDATION', fieldErrors: { code: expect.any(String) } });
  });
});

describe('addToCart : succès (ACT-3)', () => {
  it('anonyme : incrémente le cookie cartCount de qty', async () => {
    jar.set('cartCount', '3');
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 5 });
    expect(setCalls).toEqual([
      { name: 'cartCount', value: '5', options: expect.objectContaining({ path: '/', sameSite: 'lax', httpOnly: false }) },
    ]);
  });

  it('connecté : même comportement', async () => {
    jar.set('customerId', 'C1');
    expect(await addToCart({ code: 'G140804400', qty: 1 })).toEqual({ ok: true, count: 1 });
  });

  it('un produit en rupture reste ajoutable (D9)', async () => {
    expect(await addToCart({ code: 'G140804413', qty: 1 })).toEqual({ ok: true, count: 1 });
  });

  it.each(['abc', '-4', '2.5', ''])('repart de 0 si le cookie cartCount vaut « %s » (S5)', async (raw) => {
    jar.set('cartCount', raw);
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 2 });
  });
});

describe('addToCart : lecture double du cookie, E1 (module 17, P3-5)', () => {
  const written = expect.objectContaining({ path: '/', sameSite: 'lax', httpOnly: false });

  it('A1 (P3-2) : seulement cart_count=5 → 7, écrit encore seulement cartCount', async () => {
    jar.set('cart_count', '5');
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 7 });
    expect(setCalls).toEqual([{ name: 'cartCount', value: '7', options: written }]);
  });

  it('A2 (P3-3) : cart_count=5 et cartCount=3 → cart_count l’emporte, 7', async () => {
    jar.set('cart_count', '5');
    jar.set('cartCount', '3');
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 7 });
  });

  it('A3 (P3-4) : cart_count invalide et cartCount=3 → repart de 0, 2', async () => {
    jar.set('cart_count', 'abc');
    jar.set('cartCount', '3');
    expect(await addToCart({ code: 'G140804400', qty: 2 })).toEqual({ ok: true, count: 2 });
  });
});

describe('addToCart : aucun détail interne (ACT-4)', () => {
  it('ne renvoie ni champ produit, ni stack, ni message zod brut', async () => {
    const results = [
      await addToCart({ code: 'G140804400', qty: 1 }),
      await addToCart({ code: 'NOPE', qty: 1 }),
      await addToCart({ code: '<script>', qty: 'abc' }),
    ];
    for (const r of results) {
      const json = JSON.stringify(r);
      for (const leak of ['supplierCost', 'erpPayload', 'margin', 'basePrice', 'stack', 'issues', 'Expected', 'Invalid']) {
        expect(json).not.toContain(leak);
      }
    }
  });
});
