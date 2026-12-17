import 'server-only';
import { z } from 'zod';

// Configuration serveur (module 17, P1). Validée au démarrage par instrumentation.ts : une valeur
// invalide arrête le processus. Rien ici n'est en NEXT_PUBLIC_ ni envoyé au client.

/** Configuration serveur validée. Jamais envoyée au client. */
export type Env = { freeShippingEnabled: boolean };

// D2 : seulement "true" ou "false". Pas de z.coerce.boolean, qui transforme "false" en true.
// Variable absente → activée. Les autres variables sont ignorées.
const envSchema = z.object({
  FREE_SHIPPING_ENABLED: z.enum(['true', 'false']).optional(),
});

/** Valide les variables d'env brutes ; lève une erreur qui nomme la variable fautive. */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].join(', ');
    throw new Error(`Configuration invalide : ${names} doit valoir "true" ou "false" (absente : "true").`);
  }
  return { freeShippingEnabled: parsed.data.FREE_SHIPPING_ENABLED !== 'false' };
}

let cached: Env | undefined;

/** Configuration du processus, lue une seule fois dans `process.env` (redémarrage pour changer). */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
