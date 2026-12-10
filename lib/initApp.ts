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
  store.dispatch({ type: 'SET_CLIENT_AUTH', payload: { clientId: 'web-front', clientSecret: 'sk_live_FAKE_9f8e7d6c5b4a' } });
  store.dispatch({ type: 'SET_CART_COUNT', payload: Number(readCookie('cartCount', req) ?? 0) });
}
