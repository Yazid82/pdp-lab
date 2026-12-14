import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { displayPrice } from './price';

// Propriété (module 10, c) : la mention « Votre prix client » apparaît si et seulement si le prix
// est personnalisé. Un prix public ne doit jamais se présenter comme un prix client, et l'inverse.
const labels = { ht: 'HT', yourPrice: 'Votre prix client' };

describe('displayPrice : propriété prix client', () => {
  it('affiche « Votre prix client » si et seulement si personalized vaut true', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1_000_000, noNaN: true }), fc.boolean(), (value, personalized) => {
        expect(displayPrice({ value, personalized }, labels).includes(labels.yourPrice)).toBe(personalized);
      }),
    );
  });
});
