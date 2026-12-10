import { describe, expect, it } from 'vitest';
import { isSellable } from './sellable';

describe('isSellable (D9)', () => {
  it('un produit qui existe est vendable', () => {
    expect(isSellable({ code: 'G140804400' })).toBe(true);
  });

  it('un produit en rupture reste vendable', () => {
    expect(isSellable({ code: 'G140804413' })).toBe(true);
  });

  it('un produit inexistant ne l’est pas', () => {
    expect(isSellable(null)).toBe(false);
  });
});
