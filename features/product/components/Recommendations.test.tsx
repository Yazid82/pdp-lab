// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { productPath } from '@/features/product/domain/canonical';
import type { RecommendationView } from '@/features/product/domain/types';
import Recommendations from './Recommendations';

// Les liens des recommandations suivent la règle d'URL des fiches (productPath, domain/canonical.ts) :
// une seule source, la même que celle du middleware et de la page.

const recos: RecommendationView[] = [
  { code: 'G140804401', slug: 'coffret-coupe-moteur-pompe-2', name: 'Coffret 2' },
  { code: 'G140804402', slug: 'coffret-coupe-moteur-pompe-3', name: 'Coffret 3' },
];

afterEach(cleanup);

describe('Recommendations', () => {
  it('chaque lien mène à productPath(slug, code)', async () => {
    const ui = await Recommendations({ title: 'Recommandations', recommendations: Promise.resolve(recos) });
    render(ui);
    const links = within(screen.getByTestId('recommendations')).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual(
      recos.map((r) => [r.name, productPath(r.slug, r.code)]),
    );
  });
});
