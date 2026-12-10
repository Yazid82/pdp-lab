import { describe, expect, it } from 'vitest';
import { stockLabel } from './stock';

const labels = { inStock: 'En stock', outOfStock: 'Rupture' };

describe('stockLabel (FONC-5)', () => {
  it('affiche la quantité quand le produit est en stock', () => {
    expect(stockLabel(27, labels)).toBe('En stock (27)');
    expect(stockLabel(1, labels)).toBe('En stock (1)');
  });

  it('affiche « Rupture » à 0', () => {
    expect(stockLabel(0, labels)).toBe('Rupture');
  });

  it('traite un stock négatif comme une rupture', () => {
    expect(stockLabel(-2, labels)).toBe('Rupture');
  });
});
