import { describe, expect, it } from 'vitest';
import { canonicalProductPath, productPath } from './canonical';

const product = { slug: 'coffret-coupe-moteur-pompe-1', code: 'G140804400' };

describe('canonicalProductPath (STAT-3)', () => {
  it('ne redirige pas une URL déjà canonique', () => {
    expect(canonicalProductPath({ slug: 'coffret-coupe-moteur-pompe-1' }, product)).toBeNull();
  });

  it.each(['x', 'Coffret-Coupe-Moteur-Pompe-1', 'coffret-coupe-moteur-pompe-1-'])(
    'redirige le slug « %s » vers le slug canonique',
    (slug) => {
      expect(canonicalProductPath({ slug }, product)).toBe('/fr/produit/coffret-coupe-moteur-pompe-1/G140804400');
    },
  );
});

describe('productPath', () => {
  it('construit /fr/produit/<slug>/<code>', () => {
    expect(productPath('a', 'G1')).toBe('/fr/produit/a/G1');
  });
});
