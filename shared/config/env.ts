import 'server-only';

// SQUELETTE P1 (tests rouges) : signatures définitives, valeurs volontairement fausses. Remplacé par
// le schéma zod après la pose du verrou (docs/lots/module-17.md, critères P1-1 à P1-4).

/** Configuration serveur validée au démarrage (instrumentation.ts). Jamais envoyée au client. */
export type Env = { freeShippingEnabled: boolean };

/** Valide les variables d'env brutes ; lève une erreur qui nomme la variable fautive. */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  return { freeShippingEnabled: raw.FREE_SHIPPING_ENABLED === 'false' }; // volontairement inversé
}

/** Configuration du processus, lue une seule fois dans `process.env`. */
export function getEnv(): Env {
  return { freeShippingEnabled: true }; // volontairement constant : ne lit pas process.env
}
