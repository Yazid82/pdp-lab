import 'server-only';
import type { CheckName } from '@/shared/health/health';

// Logger JSON minimal (module 18, O1). Règle : des identifiants, jamais de contenu (D2). Le type est
// fermé et formatLogLine applique une liste blanche à l'exécution (protège d'un cast). Interdits :
// customerId, error.message, error.stack, en-têtes, cookies.

export type LogLevel = 'info' | 'error';
export type EventName = 'action.add_to_cart' | 'request.error' | 'health.ko';
export type Outcome = 'ok' | 'validation' | 'not_found' | 'error';
export type RouteType = 'render' | 'route' | 'action' | 'middleware';

/** Une ligne de log. Aucun champ libre : impossible d'y passer un produit, un prix ou un message. */
export type LogLine = {
  level: LogLevel;
  event: EventName;
  requestId: string;
  durationMs?: number;
  outcome?: Outcome;
  /** Code produit (identifiant public). */
  code?: string;
  authenticated?: boolean;
  routeType?: RouteType;
  /** Gabarit de route de Next (ex. `/fr/produit/[slug]/[code]`), jamais l'URL demandée. */
  routePath?: string;
  digest?: string;
  errorName?: string;
  failedChecks?: CheckName[];
};

/** Ligne JSON (sans `\n`) : `ts`, puis les seuls champs autorisés et bien formés. */
export function formatLogLine(line: LogLine, now: Date): string {
  // SQUELETTE (O1, test rouge) : valeur fausse.
  void line;
  void now;
  return '';
}

/** Écrit une ligne : stdout pour `info`, stderr pour `error`. */
export function log(line: LogLine): void {
  // SQUELETTE (O1, test rouge) : n'écrit rien.
  void line;
}

/** Nom d'une erreur (`TypeError`…), jamais son message. */
export function errorName(error: unknown): string {
  // SQUELETTE (O1, test rouge) : valeur fausse.
  void error;
  return '';
}

/** requestId de la requête en cours (en-tête du middleware), ou un nouveau ; ne lève jamais. */
export async function getRequestId(): Promise<string> {
  // SQUELETTE (O1, test rouge) : valeur fausse.
  return '';
}
