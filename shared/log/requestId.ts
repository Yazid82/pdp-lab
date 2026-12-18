// Identifiant de requête (module 18, O1). Sans `server-only` : middleware.ts l'importe (comme
// shared/http/cacheControl.ts). Il ne sert qu'aux logs : jamais renvoyé dans une réponse (D3).

/** En-tête de requête posé par le middleware, toujours réécrit (une valeur du client est écrasée). */
export const REQUEST_ID_HEADER = 'x-request-id';

/** Pose un nouvel UUID dans `headers` (écrase la valeur du client) et le renvoie. */
export function assignRequestId(headers: Headers): string {
  // SQUELETTE (O1, test rouge) : n'écrit rien.
  void headers;
  return '';
}

/** UUID reçu s'il est valide, sinon un nouvel UUID. */
export function readRequestId(value: string | null | undefined): string {
  // SQUELETTE (O1, test rouge) : valeur fausse.
  void value;
  return '';
}
