import 'server-only';
import { z } from 'zod';

// Route de santé (module 17, P2). Logique pure : les dépendances (backend, traductions, BUILD_ID) sont
// injectées par app/api/health/route.ts. Le corps ne dit que « ok » ou « ko » par vérification : ni
// message d'erreur, ni pile, ni donnée interne (P2-3).

export type Probe = 'live' | 'ready';
/** Noms des vérifications de disponibilité (aussi liste blanche du logger, module 18). */
export const CHECK_NAMES = ['backend', 'translations', 'catalog'] as const;
export type CheckName = (typeof CHECK_NAMES)[number];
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

/** Clé de traduction qui doit exister : celle du message de livraison de la PDP. */
const REQUIRED_TRANSLATION = 'product.shipping.free';

// P2-7 : seule la valeur exacte « live » demande la vivacité ; absente ou autre → disponibilité.
const liveProbeSchema = z.literal('live');

/** Query brute → sonde ; seule `probe=live` donne la vivacité, tout le reste la disponibilité (P2-7). */
export function parseProbe(params: URLSearchParams): Probe {
  return liveProbeSchema.safeParse(params.get('probe')).success ? 'live' : 'ready';
}

/** `ok` si `run` se termine à temps et que `isOk` accepte sa valeur ; `ko` sinon (exception, délai). */
async function check<T>(run: () => Promise<T>, isOk: (value: T) => boolean, timeoutMs: number): Promise<CheckStatus> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs);
  });
  try {
    const value = await Promise.race([run(), timeout]);
    return value !== 'timeout' && isOk(value) ? 'ok' : 'ko';
  } catch {
    return 'ko';
  } finally {
    clearTimeout(timer);
  }
}

async function readBuildId(read: () => Promise<string>): Promise<string> {
  try {
    const id = (await read()).trim();
    return id === '' ? 'unknown' : id;
  } catch {
    return 'unknown';
  }
}

/** Vivacité : 200 sans appel au backend. Disponibilité : 200 si tout est `ok`, sinon 503. */
export async function checkHealth(probe: Probe, deps: HealthDeps): Promise<HealthResult> {
  const buildId = await readBuildId(deps.buildId);
  if (probe === 'live') return { httpStatus: 200, body: { status: 'ok', buildId } };

  const [backend, translations, catalog] = await Promise.all([
    check(deps.product, (product) => product !== null && product !== undefined, deps.timeoutMs),
    check(deps.translations, (dict) => typeof dict[REQUIRED_TRANSLATION] === 'string', deps.timeoutMs),
    check(deps.catalogSize, (size) => size > 0, deps.timeoutMs),
  ]);
  const checks = { backend, translations, catalog };
  const allOk = Object.values(checks).every((status) => status === 'ok');
  return { httpStatus: allOk ? 200 : 503, body: { status: allOk ? 'ok' : 'ko', buildId, checks } };
}
