import 'server-only';
import type { Instrumentation } from 'next';
import { errorName, log } from './logger';
import { readRequestId, REQUEST_ID_HEADER } from './requestId';

// Trace serveur d'une erreur de rendu, de route, d'action ou de middleware (module 18, O1), appelée par
// instrumentation.onRequestError. Ni message, ni pile, ni en-têtes (cookies), ni URL demandée (D2) :
// le gabarit de route (`routePath`) remplace le chemin, le digest fait le lien avec l'écran du visiteur.

/** Digest posé par Next sur l'erreur, s'il existe (son format est revérifié par le logger). */
function digestOf(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const digest: unknown = Reflect.get(error, 'digest');
  return typeof digest === 'string' ? digest : undefined;
}

/** Écrit une ligne `request.error` : routeType, routePath, digest, errorName, requestId. */
export const logRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const header = request.headers[REQUEST_ID_HEADER];
  log({
    level: 'error',
    event: 'request.error',
    requestId: readRequestId(typeof header === 'string' ? header : null),
    routeType: context.routeType,
    routePath: context.routePath,
    digest: digestOf(error),
    errorName: errorName(error),
  });
};
