'use client';
import { useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { getOrCreateStore } from '@/lib/store';

/**
 * Îlot : le même store Redux que pages/ [Conv], créé côté client sans préchargement (liste blanche
 * vide, spec §5, PERF-3). Aucune slice n'est sérialisée dans le payload : `root.cart` est rempli
 * après l'hydratation par CartCount (D2).
 */
export default function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => getOrCreateStore());
  return <Provider store={store}>{children}</Provider>;
}
