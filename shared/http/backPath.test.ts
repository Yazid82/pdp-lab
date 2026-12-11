import { describe, expect, it } from 'vitest';
import { loginHref, safeBackPath } from './backPath';

describe('safeBackPath', () => {
  it('garde un chemin local', () => {
    expect(safeBackPath('/fr/produit-next/coffret-coupe-moteur-pompe-1/G140804400')).toBe(
      '/fr/produit-next/coffret-coupe-moteur-pompe-1/G140804400',
    );
  });

  it.each([null, undefined, '', 'https://evil.test', '//evil.test/x', '/\\evil.test', 'fr/produit'])(
    'remplace « %s » par /',
    (path) => {
      expect(safeBackPath(path)).toBe('/');
    },
  );
});

describe('loginHref', () => {
  it('encode le chemin de retour', () => {
    expect(loginHref('customer=C1', '/fr/produit-next/a/G1')).toBe(
      '/api/login?customer=C1&back=%2Ffr%2Fproduit-next%2Fa%2FG1',
    );
  });

  it('revient à / sans chemin connu', () => {
    expect(loginHref('logout=1', null)).toBe('/api/login?logout=1&back=%2F');
  });
});
