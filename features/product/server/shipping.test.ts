import { describe, expect, it } from 'vitest';
import translations from '@/data/translations-fr.json';
import { makeT } from '@/shared/i18n/server';
import { freeShippingLabels } from './shipping';

// Interrupteur de la livraison offerte (module 17, P1-6) : coupé, la page ne passe aucun libellé à
// PriceBlock, donc aucun message. Env littéral : ce test ne dépend pas de parseEnv.
const dict = translations as Record<string, string>;
const t = makeT(dict, 'test');

describe('freeShippingLabels', () => {
  it('T7 : activé → libellés traduits product.shipping.*', () => {
    expect(freeShippingLabels(t, { freeShippingEnabled: true })).toEqual({
      free: dict['product.shipping.free'],
      remaining: dict['product.shipping.remaining'],
    });
  });

  it('T8 (P1-6) : coupé → aucun libellé', () => {
    expect(freeShippingLabels(t, { freeShippingEnabled: false })).toBeUndefined();
  });
});
