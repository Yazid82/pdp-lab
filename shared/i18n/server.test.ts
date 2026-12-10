import { describe, expect, it } from 'vitest';
import { getT, makeT } from './server';

const dict = { 'header.cart': 'Panier' };

describe('makeT (ARCH-7)', () => {
  it('traduit une clé connue', () => {
    expect(makeT(dict, 'production')('header.cart')).toBe('Panier');
  });

  it('lève une erreur sur une clé manquante en test et en dev', () => {
    expect(() => makeT(dict, 'test')('nope.key')).toThrow('Traduction manquante : nope.key');
    expect(() => makeT(dict, 'development')('nope.key')).toThrow();
  });

  it('renvoie la clé en production', () => {
    expect(makeT(dict, 'production')('nope.key')).toBe('nope.key');
  });
});

describe('getT', () => {
  it('lit les traductions du backend', async () => {
    const t = await getT();
    expect(t('product.addToCart')).toBe('Ajouter au panier');
    expect(() => t('nope.key')).toThrow();
  });
});
