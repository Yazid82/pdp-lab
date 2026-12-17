import 'server-only';

// SQUELETTE P2 (tests rouges) : signatures définitives, valeurs volontairement fausses. Remplacé
// après la pose du verrou (docs/lots/module-17.md, critères P2-1 à P2-7).

export type Probe = 'live' | 'ready';
export type CheckName = 'backend' | 'translations' | 'catalog';
export type CheckStatus = 'ok' | 'ko';

/** Corps de la réponse : aucun message d'erreur, aucune pile, aucune donnée interne (P2-3). */
export type HealthBody = {
  status: 'ok' | 'ko';
  buildId: string;
  checks?: Record<CheckName, CheckStatus>;
};

export type HealthResult = { httpStatus: 200 | 503; body: HealthBody };

/** Dépendances injectées : la route branche les vraies, les tests des fausses. */
export type HealthDeps = {
  /** Lit un produit connu ; `null` ou une exception = backend en échec. */
  product: () => Promise<unknown>;
  translations: () => Promise<Record<string, string>>;
  catalogSize: () => Promise<number>;
  /** Contenu de `.next/BUILD_ID` ; une exception donne `'unknown'` (P2-5). */
  buildId: () => Promise<string>;
  /** Délai maximal de chaque vérification, en millisecondes. */
  timeoutMs: number;
};

/** En-tête de toutes les réponses de santé, 200 comme 503 (P2-4). */
export const HEALTH_CACHE_CONTROL = 'no-store';

/** Query brute → sonde ; seule `probe=live` donne la vivacité, tout le reste la disponibilité (P2-7). */
export function parseProbe(params: URLSearchParams): Probe {
  return params.get('probe') === 'live' ? 'ready' : 'live'; // volontairement inversé
}

/** Vivacité : 200 sans appel au backend. Disponibilité : 200 si tout est `ok`, sinon 503. */
export async function checkHealth(probe: Probe, deps: HealthDeps): Promise<HealthResult> {
  void probe;
  void deps;
  // volontairement faux : toujours en échec, buildId inventé
  return {
    httpStatus: 503,
    body: { status: 'ko', buildId: 'faux', checks: { backend: 'ko', translations: 'ko', catalog: 'ko' } },
  };
}
