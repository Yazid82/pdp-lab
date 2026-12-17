// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { makeStore } from '@/lib/store';
import CartCount from './CartCount';

// Compteur panier (D2, FONC-13, CACHE-4) : libellé seul au rendu serveur, nombre lu du cookie au montage.

function setCartCookie(value: string) {
  document.cookie = `cartCount=${value}; path=/`;
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/`;
}

afterEach(() => {
  cleanup();
  document.cookie = 'cartCount=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = 'cart_count=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
});

describe('CartCount', () => {
  it('rendu serveur : « Panier » seul, sans aucun nombre', () => {
    setCartCookie('3');
    const html = renderToString(
      <Provider store={makeStore()}>
        <CartCount label="Panier" />
      </Provider>,
    );
    const text = html.replace(/<[^>]*>/g, '');
    expect(text).toBe('Panier');
  });

  it('après le montage, cookie à 3 : « Panier (3) »', async () => {
    setCartCookie('3');
    render(
      <Provider store={makeStore()}>
        <CartCount label="Panier" />
      </Provider>,
    );
    expect(await screen.findByText('Panier (3)')).toBeTruthy();
  });

  it.each(['abc', '-4', '2.5'])('cookie invalide « %s » : « Panier (0) »', async (raw) => {
    setCartCookie(raw);
    render(
      <Provider store={makeStore()}>
        <CartCount label="Panier" />
      </Provider>,
    );
    expect(await screen.findByText('Panier (0)')).toBeTruthy();
  });
});

// Lecture double, étape E1 (module 17, P3) : cart_count l'emporte, même invalide ; sinon cartCount.
describe('CartCount : lecture double du cookie (E1)', () => {
  function renderMounted() {
    render(
      <Provider store={makeStore()}>
        <CartCount label="Panier" />
      </Provider>,
    );
  }

  it('C1 (P3-2) : seulement cart_count=5 → « Panier (5) »', async () => {
    setCookie('cart_count', '5');
    renderMounted();
    expect(await screen.findByText('Panier (5)')).toBeTruthy();
  });

  it('C2 (P3-3) : cart_count=5 et cartCount=3 → « Panier (5) »', async () => {
    setCookie('cart_count', '5');
    setCookie('cartCount', '3');
    renderMounted();
    expect(await screen.findByText('Panier (5)')).toBeTruthy();
  });

  it('C3 (P3-4) : cart_count invalide et cartCount=3 → « Panier (0) »', async () => {
    setCookie('cart_count', 'abc');
    setCookie('cartCount', '3');
    renderMounted();
    expect(await screen.findByText('Panier (0)')).toBeTruthy();
  });
});
