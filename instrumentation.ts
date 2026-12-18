import type { Instrumentation } from 'next';

// Appelé une fois au démarrage du serveur Next (module 17, P1-5). Next 15.5.29 attrape une erreur levée
// ici et continue de servir des 500 avec un processus vivant [Essai, 2026-12-17] : on écrit l'erreur et
// on arrête le processus (code 1) pour qu'une configuration invalide empêche vraiment le démarrage.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  try {
    const { getEnv } = await import('./shared/config/env');
    getEnv();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Module 18, O1 : trace serveur de toute erreur de requête (rendu, route, action, middleware), côté Node.
// La ligne ne contient que des identifiants (shared/log/requestError.ts).
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { logRequestError } = await import('./shared/log/requestError');
  await logRequestError(error, request, context);
};
