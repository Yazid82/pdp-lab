import { describe, expect, it } from 'vitest';
import { cartCountFromCookies, pickRawCartCookie, readCookieValue, toCartCount } from './cookie';

// Cookie panier, étape E1 « lecture double » (module 17, P3) : `cart_count` l'emporte, même invalide
// [Utilisateur, 17/12] ; sinon `cartCount` ; valeur revalidée (entier ≥ 0, sinon 0, S5).

describe('readCookieValue', () => {
  it('K1 : trouve un cookie parmi d’autres, et ne confond pas cartCount avec cart_count', () => {
    const header = 'customerId=C1; cartCount=3; cart_count=5';
    expect(readCookieValue(header, 'cart_count')).toBe('5');
    expect(readCookieValue(header, 'cartCount')).toBe('3');
  });

  it('K2 : cookie absent → undefined', () => {
    expect(readCookieValue('customerId=C1', 'cart_count')).toBeUndefined();
    expect(readCookieValue('', 'cart_count')).toBeUndefined();
  });

  it('K3 : préfixe d’un autre nom → absent (xcart_count ne compte pas)', () => {
    expect(readCookieValue('xcart_count=9', 'cart_count')).toBeUndefined();
  });
});

describe('pickRawCartCookie (règle de choix)', () => {
  it('K4 (P3-1) : seulement cartCount → sa valeur', () => {
    expect(pickRawCartCookie(undefined, '3')).toBe('3');
  });

  it('K5 (P3-2) : seulement cart_count → sa valeur', () => {
    expect(pickRawCartCookie('5', undefined)).toBe('5');
  });

  it('K6 (P3-3) : les deux → cart_count', () => {
    expect(pickRawCartCookie('5', '3')).toBe('5');
  });

  it('K7 (P3-4) : cart_count présent mais invalide → il l’emporte quand même', () => {
    expect(pickRawCartCookie('abc', '3')).toBe('abc');
  });

  it('K8 : aucun des deux → undefined', () => {
    expect(pickRawCartCookie(undefined, undefined)).toBeUndefined();
  });
});

describe('toCartCount (revalidation, S5)', () => {
  it.each([
    ['0', 0],
    ['3', 3],
    ['42', 42],
  ])('K9 : « %s » → %i', (raw, expected) => {
    expect(toCartCount(raw)).toBe(expected);
  });

  it.each(['abc', '-4', '2.5', '', undefined])('K10 (P3-4) : « %s » → 0', (raw) => {
    expect(toCartCount(raw)).toBe(0);
  });
});

describe('cartCountFromCookies (navigateur et accueil, P3-6)', () => {
  const jar = (cookies: Partial<Record<string, string>>) => (name: string) => cookies[name];

  it.each([
    { name: 'seulement cartCount=3', cookies: { cartCount: '3' }, expected: 3 },
    { name: 'seulement cart_count=5', cookies: { cart_count: '5' }, expected: 5 },
    { name: 'les deux (5 et 3)', cookies: { cart_count: '5', cartCount: '3' }, expected: 5 },
    { name: 'cart_count invalide et cartCount=3', cookies: { cart_count: 'abc', cartCount: '3' }, expected: 0 },
    { name: 'aucun', cookies: {}, expected: 0 },
  ])('K11 : $name → $expected', ({ cookies, expected }) => {
    expect(cartCountFromCookies(jar(cookies))).toBe(expected);
  });
});
