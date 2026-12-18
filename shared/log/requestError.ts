import 'server-only';
import type { Instrumentation } from 'next';

// Trace serveur d'une erreur de rendu, de route, d'action ou de middleware (module 18, O1), appelée par
// instrumentation.onRequestError. Ni message, ni pile, ni en-têtes (cookies), ni URL demandée (D2).

/** Écrit une ligne `request.error` : routeType, routePath, digest, errorName, requestId. */
export const logRequestError: Instrumentation.onRequestError = (error, request, context) => {
  // SQUELETTE (O1, test rouge) : n'écrit rien.
  void error;
  void request;
  void context;
};
