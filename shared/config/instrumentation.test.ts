import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

// instrumentation.ts (module 17, P1-5) : une configuration invalide écrit l'erreur et arrête le
// processus (code 1), car Next 15.5.29 attrape une erreur levée dans register() et continue de servir.
// process.exit et console.error sont remplacés par de fausses fonctions ; env.ts reste réel.
// Ce test est ici et non à la racine : vitest n'inclut que app/, features/ et shared/.

let exit: MockInstance<typeof process.exit>;
let consoleError: MockInstance<typeof console.error>;

beforeEach(() => {
  vi.resetModules(); // getEnv() garde sa valeur dans le module
  exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function register(): Promise<void> {
  const mod = await import('@/instrumentation');
  await mod.register();
}

describe('instrumentation.register', () => {
  it('I1 : configuration invalide → exit(1)', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('FREE_SHIPPING_ENABLED', 'oui');
    await register();
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('I2 : configuration invalide → message qui nomme FREE_SHIPPING_ENABLED', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('FREE_SHIPPING_ENABLED', 'oui');
    await register();
    expect(consoleError.mock.calls.flat().join(' ')).toMatch(/FREE_SHIPPING_ENABLED/);
  });

  it('I3 : configuration valide → pas d’exit', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('FREE_SHIPPING_ENABLED', 'true');
    await register();
    expect(exit).not.toHaveBeenCalled();
  });
});
