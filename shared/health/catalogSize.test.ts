import { describe, expect, it } from 'vitest';
import products from '@/data/products.json';
import { backend } from '@/lib/backend';

// backend.catalogSize() (module 17, P2-2) : la vérification « catalog » de la santé passe par le même
// faux backend que l'application. Ce test est ici, car vitest n'inclut pas lib/.

describe('backend.catalogSize', () => {
  it('B1 : renvoie le nombre de produits du catalogue', async () => {
    expect(products.length).toBeGreaterThan(0);
    expect(await backend.catalogSize()).toBe(products.length);
  });
});
