import { describe, expect, it } from 'vitest';
import { displayPrice, formatAmount } from './price';

const labels = { ht: 'HT', yourPrice: 'Votre prix client' };

describe('formatAmount', () => {
  it('affiche deux décimales et le symbole euro', () => {
    expect(formatAmount(313.99)).toBe('313.99 €');
    expect(formatAmount(12)).toBe('12.00 €');
    expect(formatAmount(257.47)).toBe('257.47 €');
  });
});

describe('displayPrice', () => {
  it('affiche le prix public HT sans mention personnalisée', () => {
    expect(displayPrice({ value: 313.99, personalized: false }, labels)).toBe('313.99 € HT');
  });

  it('ajoute la mention « Votre prix client » à un prix personnalisé', () => {
    expect(displayPrice({ value: 257.47, personalized: true }, labels)).toBe('257.47 € HT — Votre prix client');
  });
});
