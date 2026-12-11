import 'server-only';
import { cache } from 'react';
import { backend } from '@/lib/backend';

export type MenuLink = { id: string; label: string; url: string };
export type MenuColumn = MenuLink & { links: MenuLink[] };

// L'arbre complet du menu (12 univers, 3 niveaux, promos, compteurs) reste sur le serveur :
// seules les colonnes affichées, avec leurs libellés et URL, sont rendues (PERF-3, constat S4).
async function columns(count: number, linksPerColumn: number): Promise<MenuColumn[]> {
  const tree = await backend.menu();
  return tree.slice(0, count).map((l1) => ({
    id: l1.id,
    label: l1.label,
    url: l1.url,
    links: l1.children.slice(0, linksPerColumn).map(({ id, label, url }) => ({ id, label, url })),
  }));
}

/** Méga-menu du header : 8 colonnes de 5 liens (FONC-8). Mis en cache par requête : préchargé par la page (L18). */
export const getMegaMenu = cache((): Promise<MenuColumn[]> => columns(8, 5));

/** Footer : 6 colonnes de 4 liens (FONC-8). */
export function getFooterMenu(): Promise<MenuColumn[]> {
  return columns(6, 4);
}
