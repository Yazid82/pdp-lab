// Ce qui se passe avant chaque page (l'équivalent d'initApp chez Rubix).
import type { IncomingMessage } from 'http';
import type { Store } from 'redux';
import { api, readCookie } from './http';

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
  store.dispatch({ type: 'SET_CART_COUNT', payload: Number(readCookie('cartCount', req) ?? 0) });
}
