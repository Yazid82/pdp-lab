// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import FreeShippingNotice from './FreeShippingNotice';

// Message de livraison offerte [PO, 2026-12-15]. Zone role="status" (annonce polie implicite), sans
// attribut aria-live : le filet erreurs-panier cible `main [aria-live]` [Décision, 2026-12-15].

const labels = { free: 'Livraison offerte', remaining: 'Plus que {amount} HT pour la livraison offerte' };

afterEach(cleanup);

describe('FreeShippingNotice', () => {
  it('offerte : « Livraison offerte »', () => {
    render(<FreeShippingNotice result={{ kind: 'free' }} labels={labels} />);
    expect(screen.getByRole('status').textContent).toBe('Livraison offerte');
  });

  it('reste : « Plus que 3,01 € HT pour la livraison offerte »', () => {
    render(<FreeShippingNotice result={{ kind: 'remaining', cents: 301 }} labels={labels} />);
    expect(screen.getByRole('status').textContent).toBe('Plus que 3,01\u00a0€ HT pour la livraison offerte');
  });

  it('aucun résultat : zone présente mais vide', () => {
    render(<FreeShippingNotice result={null} labels={labels} />);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('pas d’attribut aria-live (le filet erreurs-panier cible [aria-live])', () => {
    render(<FreeShippingNotice result={{ kind: 'free' }} labels={labels} />);
    expect(screen.getByRole('status').hasAttribute('aria-live')).toBe(false);
  });
});
