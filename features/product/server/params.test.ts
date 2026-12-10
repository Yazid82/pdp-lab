import { describe, expect, it } from 'vitest';
import { parseProductParams } from './params';

describe('parseProductParams (STAT-4)', () => {
  it('accepte le produit de référence', () => {
    expect(parseProductParams({ slug: 'coffret-coupe-moteur-pompe-1', code: 'G140804400' })).toEqual({
      slug: 'coffret-coupe-moteur-pompe-1',
      code: 'G140804400',
    });
  });

  it('accepte un mauvais slug (il sera redirigé)', () => {
    expect(parseProductParams({ slug: 'x', code: 'G140804400' })).not.toBeNull();
  });

  it.each(['<script>', 'g140804400', '', 'A'.repeat(33), 'G1408 04400', '../etc'])('refuse le code « %s »', (code) => {
    expect(parseProductParams({ slug: 'x', code })).toBeNull();
  });

  it('refuse un slug vide ou absent', () => {
    expect(parseProductParams({ slug: '', code: 'G140804400' })).toBeNull();
    expect(parseProductParams({ code: 'G140804400' })).toBeNull();
  });
});
