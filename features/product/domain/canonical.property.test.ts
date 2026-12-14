import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { canonicalProductPath } from './canonical';

// Propriété (module 10, b) : suivre la redirection canonique mène à une URL qui ne redirige plus
// (pas de boucle ni de seconde redirection), quel que soit le slug demandé.
const slug = fc.stringMatching(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const code = fc.stringMatching(/^[A-Z][0-9]{3,9}$/);
const requestedSlug = fc.oneof(fc.string(), slug);
const PDP_PATH = /^\/fr\/produit\/([^/]+)\/([^/]+)$/;

describe('canonicalProductPath : propriété STAT-3', () => {
  it('appliqué à son propre résultat, ne redirige plus (idempotence)', () => {
    fc.assert(
      fc.property(slug, code, requestedSlug, fc.boolean(), (pSlug, pCode, other, alreadyCanonical) => {
        const product = { slug: pSlug, code: pCode };
        const requested = alreadyCanonical ? pSlug : other;
        const target = canonicalProductPath({ slug: requested }, product);
        if (target === null) {
          expect(requested).toBe(pSlug);
          return;
        }
        const match = PDP_PATH.exec(target);
        expect(match).not.toBeNull();
        const [, targetSlug, targetCode] = match ?? [];
        expect(targetCode).toBe(pCode);
        expect(canonicalProductPath({ slug: targetSlug ?? '' }, product)).toBeNull();
      }),
    );
  });
});
