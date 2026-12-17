// Ce qui se passe avant chaque page (l'équivalent d'initApp chez Rubix).
import type { IncomingMessage } from 'http';
import type { Store } from 'redux';
import { api, readCookie } from './http';
import { cartCountFromCookies } from '@/shared/cart/cookie';

export async function initApp(store: Store, req?: IncomingMessage) {
  const [user, translations, menu] = await Promise.all([
    api<any>('/api/user', req),
    store.getState().config.lang.translations?.['common.home'] ? null : api<Record<string, string>>('/api/translations', req),
    store.getState().menus.categories.length ? null : api<any[]>('/api/menu', req),
  ]);
  store.dispatch({ type: 'SET_USER', payload: user });
  if (translations) store.dispatch({ type: 'SET_TRANSLATIONS', payload: translations });
  if (menu) store.dispatch({ type: 'SET_MENU', payload: menu });
  // SEC-3 (L3) : plus de clientSecret en dur, il partait dans le bundle client et dans __NEXT_DATA__.
  // Module 17, E1 : `cart_count`, sinon `cartCount`, revalidé (une valeur invalide donnait NaN).
  store.dispatch({ type: 'SET_CART_COUNT', payload: cartCountFromCookies((name) => readCookie(name, req)) });
}
