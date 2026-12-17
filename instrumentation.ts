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
