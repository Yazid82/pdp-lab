import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseEnv } from './env';

// Interrupteur de la livraison offerte (module 17, P1, D2) : seules valeurs permises "true" et "false",
// pas de z.coerce.boolean (qui transforme "false" en true). Activé quand la variable est absente.

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('parseEnv : FREE_SHIPPING_ENABLED', () => {
  it('T1 (P1-1) : absente → activée', () => {
    expect(parseEnv({}).freeShippingEnabled).toBe(true);
  });

  it('T2 (P1-2) : "true" → activée', () => {
    expect(parseEnv({ FREE_SHIPPING_ENABLED: 'true' }).freeShippingEnabled).toBe(true);
  });

  it('T3 (P1-3) : "false" → coupée', () => {
    expect(parseEnv({ FREE_SHIPPING_ENABLED: 'false' }).freeShippingEnabled).toBe(false);
  });

  it.each(['', '1', '0', 'TRUE', 'False', 'yes', ' true'])('T4 (P1-4) : « %s » → erreur qui nomme la variable', (value) => {
    expect(() => parseEnv({ FREE_SHIPPING_ENABLED: value })).toThrow(/FREE_SHIPPING_ENABLED.*"true".*"false"/s);
  });

  it('T5 : les autres variables sont ignorées', () => {
    expect(parseEnv({ NODE_ENV: 'production', AUTRE: 'x' }).freeShippingEnabled).toBe(true);
  });
});

describe('getEnv', () => {
  it('T6 : lit process.env', async () => {
    vi.stubEnv('FREE_SHIPPING_ENABLED', 'false');
    vi.resetModules();
    const { getEnv } = await import('./env');
    expect(getEnv().freeShippingEnabled).toBe(false);
  });
});
