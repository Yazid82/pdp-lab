// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { makeStore } from '@/lib/store';
import type { PriceView } from '@/features/product/domain/types';
import PriceBlock from './PriceBlock';

// PriceBlock est un Server Component asynchrone : on attend son rendu, puis on monte le résultat
// (îlots AddToCart et ProductLoadedTracker compris) dans jsdom.

const labels = { ht: 'HT', yourPrice: 'Votre prix client', inStock: 'En stock', outOfStock: 'Rupture' };
const cartLabels = { quantity: 'Quantité', submit: 'Ajouter au panier', notFound: 'Indisponible', network: 'Erreur réseau' };

async function renderPriceBlock(price: PriceView | null) {
  const ui = await PriceBlock({ code: 'G140804400', price: Promise.resolve(price), labels, addToCart: vi.fn(), cartLabels });
  render(<Provider store={makeStore()}>{ui}</Provider>);
}

function events(name: string): unknown[] {
  const dl: unknown = Reflect.get(window, 'dataLayer');
  return Array.isArray(dl) ? dl.filter((e: unknown) => typeof e === 'object' && e !== null && Reflect.get(e, 'event') === name) : [];
}

beforeEach(() => {
  Reflect.set(window, 'dataLayer', []);
});
afterEach(cleanup);

describe('PriceBlock (§6)', () => {
  it('prix indisponible : pas de prix, bouton désactivé, pas de product_loaded', async () => {
    await renderPriceBlock(null);
    expect(screen.getByTestId('price').textContent).toBe('');
    expect(screen.getByRole('button', { name: 'Ajouter au panier' }).hasAttribute('disabled')).toBe(true);
    expect(events('product_loaded')).toEqual([]);
  });

  it('rupture : « Rupture » et bouton actif (D9)', async () => {
    await renderPriceBlock({ value: 313.99, currency: 'EUR', personalized: false, stock: 0 });
    expect(screen.getByText('Rupture')).toBeTruthy();
    expect(screen.getByTestId('price').textContent).toBe('313.99 € HT');
    expect(screen.getByRole('button', { name: 'Ajouter au panier' }).hasAttribute('disabled')).toBe(false);
  });
});

describe('PriceBlock : livraison offerte [PO, 2026-12-15]', () => {
  const shippingLabels = { free: 'Livraison offerte', remaining: 'Plus que {amount} HT pour la livraison offerte' };

  async function renderWithShipping(price: PriceView | null, sellable: boolean) {
    const ui = await PriceBlock({
      code: 'G140804408',
      price: Promise.resolve(price),
      labels,
      addToCart: vi.fn(),
      cartLabels,
      sellable,
      shippingLabels,
    });
    render(<Provider store={makeStore()}>{ui}</Provider>);
  }

  it('prix public 119,99 € → « Livraison offerte »', async () => {
    await renderWithShipping({ value: 119.99, currency: 'EUR', personalized: false, stock: 4 }, true);
    expect(screen.getByRole('status').textContent).toBe('Livraison offerte');
  });

  it('prix personnalisé 98,39 € → « Plus que 1,61 € HT… »', async () => {
    await renderWithShipping({ value: 98.39, currency: 'EUR', personalized: true, stock: 4 }, true);
    expect(screen.getByRole('status').textContent).toBe('Plus que 1,61\u00a0€ HT pour la livraison offerte');
  });

  it('prix indisponible → aucun message', async () => {
    await renderWithShipping(null, true);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('produit non vendable → aucun message', async () => {
    await renderWithShipping({ value: 119.99, currency: 'EUR', personalized: false, stock: 4 }, false);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
