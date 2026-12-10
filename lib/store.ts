// Store Redux « à la Rubix » : un gros store global, créé par requête côté serveur,
// singleton côté client, et sérialisé EN ENTIER dans __NEXT_DATA__.
import { combineReducers, createStore, type Store } from 'redux';

type Action = { type: string; payload?: any };

// --- config (monté deux fois, comme chez Rubix) ---
const configInitial = {
  lang: { currentLang: 'fr', translations: {} as Record<string, string> },
  clientAuthInfos: { clientId: '', clientSecret: '' },
  environment: 'production',
  history: [] as string[],
};
function config(state = configInitial, a: Action) {
  switch (a.type) {
    case 'SET_TRANSLATIONS': return { ...state, lang: { ...state.lang, translations: a.payload } };
    case 'SET_CLIENT_AUTH': return { ...state, clientAuthInfos: a.payload };
    case 'PUSH_HISTORY': return { ...state, history: [...state.history, a.payload].slice(-5) };
    default: return state;
  }
}

function user(state = { current: null as null | { id: string; name: string; account: string } }, a: Action) {
  return a.type === 'SET_USER' ? { current: a.payload } : state;
}
function cart(state = { count: 0 }, a: Action) {
  return a.type === 'SET_CART_COUNT' ? { count: a.payload } : state;
}

// --- menus (l'arbre complet) et header (une copie partielle du même arbre) ---
function menus(state = { categories: [] as any[] }, a: Action) {
  return a.type === 'SET_MENU' ? { categories: a.payload } : state;
}
function header(state = { menuProducts: [] as any[], open: false }, a: Action) {
  switch (a.type) {
    case 'SET_MENU': return { ...state, menuProducts: a.payload.slice(0, 8) };
    case 'TOGGLE_MENU': return { ...state, open: !state.open };
    default: return state;
  }
}

// --- produit ---
const productsInitial = { current: null as any, medias: [] as any[], price: null as any, recommendations: [] as any[] };
function products(state = productsInitial, a: Action) {
  switch (a.type) {
    case 'SET_PRODUCT': return { ...state, current: a.payload, price: null, recommendations: [] };
    case 'SET_MEDIAS': return { ...state, medias: a.payload };
    case 'SET_PRICE': return { ...state, price: a.payload };
    case 'SET_RECOMMENDATIONS': return { ...state, recommendations: a.payload };
    default: return state;
  }
}

// --- slices sans rapport avec la PDP, toujours sérialisées ---
const empty = (initial: object) => (s = initial) => s;
const otherSlices = {
  checkout: empty({ step: 0, addresses: [], deliveryModes: [], paymentModes: [], errors: {} }),
  orders: empty({ list: [], filters: { from: null, to: null, status: [] }, page: 0 }),
  quotes: empty({ list: [], draft: null, page: 0 }),
  wishlist: empty({ lists: [], current: null }),
  myAccount: empty({ addresses: [], contacts: [], preferences: {} }),
  approvals: empty({ pending: [], history: [] }),
  claims: empty({ list: [], form: {} }),
  register: empty({ step: 0, form: {} }),
};

const rootReducer = combineReducers({
  config,                                   // 1er montage
  root: combineReducers({ config, user, cart }), // 2e montage du même reducer
  menus,
  header,
  products,
  ...otherSlices,
});

export type RootState = ReturnType<typeof rootReducer>;

export function makeStore(preloaded?: Partial<RootState>): Store<RootState, Action> {
  return createStore(rootReducer, preloaded as any);
}

let clientStore: Store<RootState, Action> | undefined;
export function getOrCreateStore(preloaded?: Partial<RootState>) {
  if (typeof window === 'undefined') return makeStore(preloaded);
  if (!clientStore) clientStore = makeStore(preloaded);
  return clientStore;
}
