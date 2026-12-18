import 'server-only';
import { headers } from 'next/headers';
import { z } from 'zod';
import { CHECK_NAMES, type CheckName } from '@/shared/health/health';
import { readRequestId, REQUEST_ID_HEADER } from './requestId';

// Logger JSON minimal (module 18, O1). Règle : des identifiants, jamais de contenu (D2). Le type est
// fermé et formatLogLine applique une liste blanche à l'exécution (protège d'un cast) : une clé
// inconnue est ignorée, un champ mal formé est écarté. Interdits : customerId, error.message,
// error.stack, en-têtes, cookies, et tout champ qu'aucun critère n'exige (`authenticated` : D2 modifiée).

const LEVELS = ['info', 'error'] as const;
const EVENTS = ['action.add_to_cart', 'request.error', 'health.ko'] as const;
const OUTCOMES = ['ok', 'validation', 'not_found', 'error'] as const;
const ROUTE_TYPES = ['render', 'route', 'action', 'middleware'] as const;

export type LogLevel = (typeof LEVELS)[number];
export type EventName = (typeof EVENTS)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type RouteType = (typeof ROUTE_TYPES)[number];

/** Une ligne de log. Aucun champ libre : impossible d'y passer un produit, un prix ou un message. */
export type LogLine = {
  level: LogLevel;
  event: EventName;
  requestId: string;
  durationMs?: number;
  outcome?: Outcome;
  /** Code produit (identifiant public). */
  code?: string;
  routeType?: RouteType;
  /** Gabarit de route de Next (ex. `/fr/produit/[slug]/[code]`), jamais l'URL demandée. */
  routePath?: string;
  digest?: string;
  errorName?: string;
  failedChecks?: CheckName[];
};

type OptionalField = Exclude<keyof LogLine, 'level' | 'event' | 'requestId'>;

/** Liste blanche : seuls ces champs facultatifs sortent, et seulement s'ils ont leur format. */
const OPTIONAL_FIELDS: Record<OptionalField, z.ZodType> = {
  durationMs: z.number().finite().nonnegative(),
  outcome: z.enum(OUTCOMES),
  code: z.string().regex(/^[A-Z0-9]{1,32}$/),
  routeType: z.enum(ROUTE_TYPES),
  // Un gabarit de route : ni query (`?`), ni fragment, ni espace.
  routePath: z.string().regex(/^\/[A-Za-z0-9_\-./[\]]{0,200}$/),
  digest: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  errorName: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/),
  failedChecks: z.array(z.enum(CHECK_NAMES)).min(1),
};

const levelSchema = z.enum(LEVELS);
const eventSchema = z.enum(EVENTS);

/** Ligne JSON (sans `\n`) : `ts`, puis les seuls champs autorisés et bien formés. */
export function formatLogLine(line: LogLine, now: Date): string {
  const level = levelSchema.safeParse(line.level);
  const event = eventSchema.safeParse(line.event);
  const out: Record<string, unknown> = {
    ts: now.toISOString(),
    // Un champ obligatoire mal formé est remplacé, jamais recopié.
    level: level.success ? level.data : 'error',
    event: event.success ? event.data : 'invalid',
    requestId: readRequestId(line.requestId),
  };
  for (const [key, schema] of Object.entries(OPTIONAL_FIELDS)) {
    const parsed = schema.safeParse(Reflect.get(line, key));
    if (parsed.success) out[key] = parsed.data;
  }
  return JSON.stringify(out);
}

/** Écrit une ligne : stdout pour `info`, stderr pour `error`. */
export function log(line: LogLine): void {
  const stream = line.level === 'info' ? process.stdout : process.stderr;
  stream.write(`${formatLogLine(line, new Date())}\n`);
}

const errorNameSchema = OPTIONAL_FIELDS.errorName;

/** Nom d'une erreur (`TypeError`…), jamais son message. */
export function errorName(error: unknown): string {
  if (!(error instanceof Error)) return 'NonError';
  return errorNameSchema.safeParse(error.name).success ? error.name : 'Error';
}

/** requestId de la requête en cours (en-tête du middleware), ou un nouveau ; ne lève jamais. */
export async function getRequestId(): Promise<string> {
  try {
    return readRequestId((await headers()).get(REQUEST_ID_HEADER));
  } catch {
    return readRequestId(null); // hors requête (tests, script) : nouvel identifiant
  }
}
