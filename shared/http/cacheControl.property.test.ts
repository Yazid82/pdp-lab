import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { cacheControlFor } from '@/shared/http/cacheControl';

// Propriété (module 10, a) : une page servie à un client connecté (cookie customerId non vide,
// quelle que soit sa valeur) n'est jamais publique, sinon un CDN pourrait la resservir à un autre.
describe('cacheControlFor : propriété D1', () => {
  it('ne renvoie jamais public pour un client connecté sur une page', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (customerId) => {
        expect(cacheControlFor(customerId, 'page')).not.toMatch(/\bpublic\b/);
      }),
    );
  });
});
