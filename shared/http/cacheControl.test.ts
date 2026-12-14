import { describe, expect, it } from 'vitest';
import { cacheControlFor, NOT_FOUND_CACHE, PRIVATE_CACHE, PUBLIC_CACHE, REDIRECT_CACHE } from '@/shared/http/cacheControl';

describe('cacheControlFor (D1)', () => {
  it('rend la page publique sans cookie customerId', () => {
    expect(cacheControlFor(undefined)).toBe(PUBLIC_CACHE);
  });

  it('traite un cookie vide comme anonyme', () => {
    expect(cacheControlFor('')).toBe(PUBLIC_CACHE);
  });

  it('rend la page privée pour un client connecté', () => {
    expect(cacheControlFor('C1')).toBe(PRIVATE_CACHE);
  });

  // Les tests ci-dessus comparent à la constante elle-même : sans ces valeurs figées, vider
  // PUBLIC_CACHE ou PRIVATE_CACHE ne casserait rien (mutants survivants, module 10).
  it('fige les valeurs D1 envoyées au CDN', () => {
    expect(cacheControlFor(undefined)).toBe('public, s-maxage=3600, stale-while-revalidate=3600');
    expect(cacheControlFor('C1')).toBe('private, no-store');
  });
});

describe('cacheControlFor : 404 et redirection (lot 5)', () => {
  it.each([undefined, 'C1'])('404 en no-store (customerId %s)', (customerId) => {
    expect(cacheControlFor(customerId, 'notFound')).toBe(NOT_FOUND_CACHE);
    expect(NOT_FOUND_CACHE).toBe('no-store');
  });

  it.each([undefined, 'C1'])('redirection de slug en public, s-maxage=60 (customerId %s)', (customerId) => {
    expect(cacheControlFor(customerId, 'redirect')).toBe(REDIRECT_CACHE);
    expect(REDIRECT_CACHE).toBe('public, s-maxage=60');
  });

  it('page : politique D1 inchangée', () => {
    expect(cacheControlFor(undefined, 'page')).toBe(PUBLIC_CACHE);
    expect(cacheControlFor('C1', 'page')).toBe(PRIVATE_CACHE);
  });
});
