// Retour après connexion / déconnexion (L16). Fonctions pures : utilisées par middleware.ts et Header.

/** En-tête de requête posé par middleware.ts : chemin de la page demandée, lu par le Header serveur. */
export const PATHNAME_HEADER = 'x-pdp-pathname';

/**
 * Chemin de retour sûr : un chemin local seulement (`/…`, pas `//hote` ni `/\hote`), sinon `/`.
 * `/api/login` redirige vers `back` sans le vérifier : on ne lui passe jamais une URL externe.
 */
export function safeBackPath(path: string | null | undefined): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return '/';
  return path;
}

/** Lien de connexion simulée (R4) avec retour sur la page en cours. */
export function loginHref(query: string, back: string | null | undefined): string {
  return `/api/login?${query}&back=${encodeURIComponent(safeBackPath(back))}`;
}
