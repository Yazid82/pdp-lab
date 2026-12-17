// Appelé une fois au démarrage du serveur Next (module 17, P1-5) : une configuration invalide lève
// une erreur ici, et le serveur ne démarre pas.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getEnv } = await import('./shared/config/env');
    getEnv();
  }
}
