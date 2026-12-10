import { describe, expect, it } from 'vitest';
import { cacheControlFor, PRIVATE_CACHE, PUBLIC_CACHE } from '@/shared/http/cacheControl';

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
});
