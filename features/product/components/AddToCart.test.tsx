// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { makeStore } from '@/lib/store';
import AddToCart, { type AddToCartAction, type AddToCartResult } from './AddToCart';

// Îlot AddToCart (spec §6, ACT-5, TRACK-3). L'action serveur est une fonction factice passée en prop ;
// le store Redux et le tracking sont réels.

const labels = { quantity: 'Quantité', submit: 'Ajouter au panier', notFound: 'Produit indisponible', network: 'Erreur réseau' };

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function setup(action: AddToCartAction) {
  const store = makeStore();
  render(
    <Provider store={store}>
      <AddToCart code="G140804400" action={action} labels={labels} disabled={false} />
    </Provider>,
  );
  return {
    store,
    user: userEvent.setup(),
    qty: screen.getByLabelText('Quantité'),
    button: screen.getByRole('button', { name: 'Ajouter au panier' }),
  };
}

function events(name: string): unknown[] {
  const dl: unknown = Reflect.get(window, 'dataLayer');
  return Array.isArray(dl) ? dl.filter((e: unknown) => typeof e === 'object' && e !== null && Reflect.get(e, 'event') === name) : [];
}

beforeEach(() => {
  Reflect.set(window, 'dataLayer', []);
});
afterEach(cleanup);

describe('AddToCart : envoi (§6)', () => {
  it('désactive le bouton pendant l’appel, puis le réactive', async () => {
    const d = deferred<AddToCartResult>();
    const { user, button } = setup(vi.fn(() => d.promise));
    await user.click(button);
    expect(button.hasAttribute('disabled')).toBe(true);
    d.resolve({ ok: true, count: 1 });
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false));
  });

  it('un double clic n’appelle l’action qu’une fois', async () => {
    const d = deferred<AddToCartResult>();
    const action = vi.fn(() => d.promise);
    const { user, button } = setup(action);
    await user.dblClick(button);
    expect(action).toHaveBeenCalledTimes(1);
    d.resolve({ ok: true, count: 1 });
    await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false));
  });
});

describe('AddToCart : erreurs (§6, ACT-5)', () => {
  it('NOT_FOUND : message global dans une zone aria-live', async () => {
    const { user, button } = setup(vi.fn(async (): Promise<AddToCartResult> => ({ ok: false, error: 'NOT_FOUND' })));
    await user.click(button);
    const message = await screen.findByText(labels.notFound);
    expect(message.getAttribute('aria-live')).toBe('polite');
  });

  it('VALIDATION sans erreur de quantité : message global', async () => {
    const { user, button } = setup(
      vi.fn(async (): Promise<AddToCartResult> => ({ ok: false, error: 'VALIDATION', fieldErrors: { code: 'Code invalide' } })),
    );
    await user.click(button);
    expect((await screen.findByText(labels.notFound)).getAttribute('aria-live')).toBe('polite');
  });

  it('action rejetée (réseau) : message réseau', async () => {
    const { user, button } = setup(vi.fn(async (): Promise<AddToCartResult> => Promise.reject(new Error('offline'))));
    await user.click(button);
    expect((await screen.findByText(labels.network)).getAttribute('aria-live')).toBe('polite');
  });

  it('erreur de quantité : champ aria-invalid, relié au message par aria-describedby', async () => {
    const { user, qty, button } = setup(
      vi.fn(async (): Promise<AddToCartResult> => ({ ok: false, error: 'VALIDATION', fieldErrors: { qty: 'Quantité invalide' } })),
    );
    await user.clear(qty);
    await user.type(qty, '0');
    await user.click(button);
    const message = await screen.findByText('Quantité invalide');
    expect(qty.getAttribute('aria-invalid')).toBe('true');
    expect(qty.getAttribute('aria-describedby')).toBe(message.id);
  });
});

describe('AddToCart : effets (TRACK-3)', () => {
  it('succès : SET_CART_COUNT puis add_to_cart {code, qty}', async () => {
    const { user, qty, button, store } = setup(vi.fn(async (): Promise<AddToCartResult> => ({ ok: true, count: 5 })));
    await user.clear(qty);
    await user.type(qty, '2');
    await user.click(button);
    await waitFor(() => expect(store.getState().root.cart.count).toBe(5));
    expect(events('add_to_cart')).toEqual([{ event: 'add_to_cart', code: 'G140804400', qty: 2 }]);
  });

  it('échec : aucun événement add_to_cart', async () => {
    const { user, button, store } = setup(vi.fn(async (): Promise<AddToCartResult> => ({ ok: false, error: 'NOT_FOUND' })));
    await user.click(button);
    await screen.findByText(labels.notFound);
    expect(events('add_to_cart')).toEqual([]);
    expect(store.getState().root.cart.count).toBe(0);
  });
});

describe('AddToCart : livraison offerte [PO, 2026-12-15]', () => {
  const shippingLabels = { free: 'Livraison offerte', remaining: 'Plus que {amount} HT pour la livraison offerte' };

  function setupShipping(unitPriceCents: number | null) {
    render(
      <Provider store={makeStore()}>
        <AddToCart
          code="G140804410"
          action={vi.fn()}
          labels={labels}
          disabled={false}
          unitPriceCents={unitPriceCents}
          shippingLabels={shippingLabels}
        />
      </Provider>,
    );
    return { user: userEvent.setup(), qty: screen.getByLabelText('Quantité') };
  }

  it('96,99 € : quantité 1 → reste 3,01 €, quantité 2 → offerte', async () => {
    const { user, qty } = setupShipping(9_699);
    expect(screen.getByRole('status').textContent).toBe('Plus que 3,01\u00a0€ HT pour la livraison offerte');
    await user.clear(qty);
    await user.type(qty, '2');
    expect(screen.getByRole('status').textContent).toBe('Livraison offerte');
  });

  it.each(['', '0', '1000', '1.5'])('quantité invalide « %s » → aucun message', async (value) => {
    const { user, qty } = setupShipping(9_699);
    await user.clear(qty);
    if (value) await user.type(qty, value);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('sans prix unitaire (prix absent ou produit non vendable) → pas de zone de message', () => {
    setupShipping(null);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
