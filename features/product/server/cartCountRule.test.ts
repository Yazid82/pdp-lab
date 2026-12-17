import { describe, expect, it } from 'vitest';
import { toCartCount } from '@/shared/cart/cookie';
import { parseCartCount } from './cartSchema';

// Règle « entier ≥ 0, sinon 0 » du compteur panier (S5, R5, module 17 P3-4). Elle existe en deux
// exemplaires : parseCartCount (serveur, zod) et toCartCount (navigateur et accueil, sans zod, pour ne
// pas l'ajouter au bundle client). Une seule table de cas, lancée contre les deux, pour qu'ils restent
// d'accord. Les cas limites figent le comportement actuel (« 1e3 » → 1000 des deux côtés).

const CASES: [raw: string | undefined, expected: number][] = [
  ['0', 0],
  ['3', 3],
  ['42', 42],
  ['1e3', 1000],
  ['abc', 0],
  ['-4', 0],
  ['2.5', 0],
  ['', 0],
  [' ', 0],
  [undefined, 0],
];

const RULES = [
  { name: 'toCartCount', rule: toCartCount },
  { name: 'parseCartCount', rule: parseCartCount },
] as const;

describe.each(RULES)('règle du compteur panier : $name', ({ rule }) => {
  it.each(CASES)('K9 : « %s » → %i', (raw, expected) => {
    expect(rule(raw)).toBe(expected);
  });
});
