import { describe, expect, it } from 'vitest';
import { FREE_SHIPPING_THRESHOLD_CENTS, formatEuroFr, freeShipping, freeShippingMessage, toCents } from './freeShipping';

// Livraison offerte [PO, 2026-12-15] : montant HT = prix unitaire HT × quantité, en centimes.
// ≥ 100,00 € HT → offerte ; sinon, montant restant. Quantité invalide → aucun message.

const labels = { free: 'Livraison offerte', remaining: 'Plus que {amount} HT pour la livraison offerte' };
const NNBSP = '\u00a0'; // espace insécable U+00A0, placée par Intl fr-FR avant « € » (U+202F ne sert qu’aux milliers)

describe('freeShipping : frontière à 100,00 € HT', () => {
  it('le seuil vaut 10 000 centimes', () => {
    expect(FREE_SHIPPING_THRESHOLD_CENTS).toBe(10_000);
  });

  it('99,99 € → il reste 0,01 €', () => {
    expect(freeShipping(9_999, 1)).toEqual({ kind: 'remaining', cents: 1 });
  });

  it('100,00 € pile → offerte', () => {
    expect(freeShipping(10_000, 1)).toEqual({ kind: 'free' });
  });

  it('100,01 € → offerte', () => {
    expect(freeShipping(10_001, 1)).toEqual({ kind: 'free' });
  });
});

describe('freeShipping : la quantité multiplie le prix unitaire', () => {
  it('50,00 € × 2 = 100,00 € → offerte', () => {
    expect(freeShipping(5_000, 2)).toEqual({ kind: 'free' });
  });

  it('33,33 € × 3 = 99,99 € → il reste 0,01 €', () => {
    expect(freeShipping(3_333, 3)).toEqual({ kind: 'remaining', cents: 1 });
  });

  it('33,34 € × 3 = 100,02 € → offerte', () => {
    expect(freeShipping(3_334, 3)).toEqual({ kind: 'free' });
  });

  it('96,99 € × 1 (G140804410) → il reste 3,01 €', () => {
    expect(freeShipping(9_699, 1)).toEqual({ kind: 'remaining', cents: 301 });
  });

  it('87,50 € × 1 → il reste 12,50 € (exemple du ticket)', () => {
    expect(freeShipping(8_750, 1)).toEqual({ kind: 'remaining', cents: 1_250 });
  });

  it('0,00 € → il reste 100,00 €', () => {
    expect(freeShipping(0, 1)).toEqual({ kind: 'remaining', cents: 10_000 });
  });
});

describe('freeShipping : quantité invalide → aucun message', () => {
  it.each([0, -1, 1_000, 1.5, Number.NaN])('qty %s → null', (qty) => {
    expect(freeShipping(5_000, qty)).toBeNull();
  });

  it('les bornes 1 et 999 sont valides', () => {
    expect(freeShipping(5_000, 1)).toEqual({ kind: 'remaining', cents: 5_000 });
    expect(freeShipping(5_000, 999)).toEqual({ kind: 'free' });
  });
});

describe('toCents : prix backend en euros, à 2 décimales', () => {
  it.each([
    [96.99, 9_699],
    [98.39, 9_839],
    [0.29, 29],
    [119.99, 11_999],
    [100, 10_000],
  ])('%s € → %s centimes', (euros, cents) => {
    expect(toCents(euros)).toBe(cents);
  });
});

describe('formatEuroFr', () => {
  it('12,50 € (virgule décimale, espace insécable fine avant €)', () => {
    expect(formatEuroFr(1_250)).toBe(`12,50${NNBSP}€`);
  });

  it('0,01 € et 100,00 €', () => {
    expect(formatEuroFr(1)).toBe(`0,01${NNBSP}€`);
    expect(formatEuroFr(10_000)).toBe(`100,00${NNBSP}€`);
  });
});

describe('freeShippingMessage', () => {
  it('offerte → « Livraison offerte »', () => {
    expect(freeShippingMessage({ kind: 'free' }, labels)).toBe('Livraison offerte');
  });

  it('reste → montant fr-FR inséré dans le libellé', () => {
    expect(freeShippingMessage({ kind: 'remaining', cents: 301 }, labels)).toBe(
      `Plus que 3,01${NNBSP}€ HT pour la livraison offerte`,
    );
  });
});
