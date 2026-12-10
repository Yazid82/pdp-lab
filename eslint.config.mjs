import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

// Frontières de la spec (ARCH-1, ARCH-2, ARCH-6, SEC-5). eslint-config-next 15 n'existe qu'en
// format « eslintrc » : FlatCompat le traduit (paquet livré avec eslint).
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

// Code migré : app/, features/, shared/ et le middleware. pages/, components/ et lib/ restent
// l'ancien code, qui n'est pas soumis aux frontières.
const NEW_CODE = ['app/**', 'features/**', 'shared/**', 'middleware.ts'];

// SEC-5 : l'accès backend est direct (D4), jamais via lib/http qui reconstruit l'URL à partir de
// req.headers.host (S1).
const NO_LIB_HTTP = {
  group: ['@/lib/http', '**/lib/http'],
  message: 'SEC-5 : pas de lib/http dans le code migré, accès backend direct (D4).',
};
// ARCH-1 et ARCH-2 : components/ et domain/ n'importent jamais server/.
const NO_SERVER = {
  group: ['@/features/*/server', '@/features/*/server/**', '**/server', '**/server/**'],
  message: 'ARCH-1/ARCH-2 : components/ et domain/ n’importent pas server/.',
};
// ARCH-2 : domain/ est de la logique pure, sans React ni Next.
const NO_FRAMEWORK = {
  group: ['react', 'react/**', 'react-dom', 'react-dom/**', 'next', 'next/**'],
  message: 'ARCH-2 : domain/ est pur, sans React ni Next.',
};

const restrictImports = (...patterns) => ['error', { patterns }];

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'next-env.d.ts'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    files: NEW_CODE,
    rules: {
      // ARCH-6
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-expect-error': true }],
      // SEC-5 (le grep de headers.host devient une règle)
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='host'][object.property.name='headers']",
          message: 'SEC-5 : aucune URL construite à partir de headers.host.',
        },
      ],
      'no-restricted-imports': restrictImports(NO_LIB_HTTP),
    },
  },
  // Une règle redéfinie remplace la précédente : chaque bloc répète NO_LIB_HTTP.
  {
    files: ['features/**/components/**'],
    rules: { 'no-restricted-imports': restrictImports(NO_LIB_HTTP, NO_SERVER) },
  },
  {
    files: ['features/**/domain/**'],
    rules: { 'no-restricted-imports': restrictImports(NO_LIB_HTTP, NO_SERVER, NO_FRAMEWORK) },
  },
  // Ancien code (supprimé à la bascule) : ses écarts connus restent visibles en warning sans
  // bloquer `npm run lint`. On ne corrige pas l'ancien code pendant la migration.
  {
    files: ['pages/**', 'components/**', 'lib/**'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@next/next/no-html-link-for-pages': 'warn',
    },
  },
];

export default config;
