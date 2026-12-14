import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import rule from './require-auth-in-actions.mjs';

// RuleTester branché sur vitest : chaque cas devient un test `it` de vitest.
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const ruleTester = new RuleTester({ languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } });

const missing = (name: string) => ({ messageId: 'missing', data: { name } });

ruleTester.run('require-auth-in-actions', rule, {
  valid: [
    {
      name: "fichier sans 'use server' : la règle ne s'applique pas",
      code: `export async function addToCart(input) { return input; }`,
    },
    {
      name: 'déclaration de fonction exportée qui appelle requireUser()',
      code: `'use server';
        export async function addToCart(input) { await requireUser(); return input; }`,
    },
    {
      name: 'fonction fléchée exportée qui garde le résultat de requireUser()',
      code: `'use server';
        export const addToCart = async (input) => { const user = await requireUser(); return { user, input }; };`,
    },
    {
      name: 'fonction fléchée à corps expression qui est l’appel lui-même',
      code: `'use server';
        export const whoAmI = async () => requireUser();`,
    },
    {
      name: 'expression de fonction exportée, export par défaut et export { f }',
      code: `'use server';
        const remove = async function (id) { await requireUser(); return id; };
        async function clear() { await requireUser(); }
        export { remove, clear as emptyCart };
        export default async function () { await requireUser(); }`,
    },
    {
      name: 'option allow : le nom exporté listé est dispensé',
      code: `'use server';
        export async function addToCart(input) { return input; }`,
      options: [{ allow: ['addToCart'] }],
    },
    {
      name: 'export qui n’est pas une fonction : ignoré',
      code: `'use server';
        export const LIMIT = 10;`,
    },
  ],
  invalid: [
    {
      name: 'déclaration de fonction exportée sans requireUser()',
      code: `'use server';
        export async function addToCart(input) { return input; }`,
      errors: [missing('addToCart')],
    },
    {
      name: 'fonction fléchée exportée sans requireUser()',
      code: `'use server';
        export const addToCart = async (input) => { return input; };`,
      errors: [missing('addToCart')],
    },
    {
      name: 'fonction fléchée à corps expression qui n’appelle pas requireUser()',
      code: `'use server';
        export const addToCart = async (input) => save(input);`,
      errors: [missing('addToCart')],
    },
    {
      name: 'requireUser() seulement dans une fonction imbriquée',
      code: `'use server';
        export async function addToCart(input) { const check = async () => { await requireUser(); }; return input; }`,
      errors: [missing('addToCart')],
    },
    {
      name: 'requireUser() seulement dans un if ou un try',
      code: `'use server';
        export async function addToCart(input) { if (input) { await requireUser(); } try { await requireUser(); } catch {} }`,
      errors: [missing('addToCart')],
    },
    {
      name: 'export { f } et export par défaut sans requireUser()',
      code: `'use server';
        const remove = async function (id) { return id; };
        export { remove as removeLine };
        export default async () => {};`,
      errors: [missing('removeLine'), missing('default')],
    },
    {
      name: 'autre fonction appelée requireUser… : seul le nom exact compte',
      code: `'use server';
        export async function addToCart(input) { await auth.requireUser(); await requireUserLater(); }`,
      errors: [missing('addToCart')],
    },
    {
      name: 'option allow : seul le nom listé est dispensé, pas les autres exports',
      code: `'use server';
        export async function addToCart(input) { return input; }
        export const removeFromCart = async (input) => input;`,
      options: [{ allow: ['addToCart'] }],
      errors: [missing('removeFromCart')],
    },
  ],
});
