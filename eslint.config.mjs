import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';
import requireAuthInActions from './eslint-rules/require-auth-in-actions.mjs';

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

// Conventions encodées (module 11).
// App Router : la navigation vient de next/navigation, jamais de next/router (Pages Router).
const NO_NEXT_ROUTER = {
  name: 'next/router',
  message: 'Dans app/, utiliser next/navigation (next/router est réservé au Pages Router).',
};
// Un layout est partagé entre les pages et n'est pas rendu à nouveau à la navigation : lire les
// cookies ou les en-têtes y rendrait tout le segment dynamique et figerait une valeur par visiteur.
const NO_REQUEST_IN_LAYOUT = {
  name: 'next/headers',
  importNames: ['cookies', 'headers'],
  message: 'Pas de cookies() ni de headers() dans un layout : les lire dans la page ou un composant serveur.',
};
// `x as any` (et `<any>x`) : pas de cast vers any, nulle part (ancien code compris).
const NO_AS_ANY = {
  selector: 'TSAsExpression > TSAnyKeyword.typeAnnotation, TSTypeAssertion > TSAnyKeyword.typeAnnotation',
  message: 'Pas de cast « as any » : typer la valeur, ou passer par unknown et la valider.',
};
// SEC-5 (le grep de headers.host devient une règle)
const NO_HEADERS_HOST = {
  selector: "MemberExpression[property.name='host'][object.property.name='headers']",
  message: 'SEC-5 : aucune URL construite à partir de headers.host.',
};
const restrictImportsWith = (paths, ...patterns) => ['error', { paths, patterns }];

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'next-env.d.ts', '.visual-review/**'] },
  // Pas de contournement par commentaire : eslint-disable, /* eslint … */ et /* global */ sont
  // ignorés (et signalés). Une exception se déclare ici, sur un fichier exact (CODEOWNERS).
  { linterOptions: { noInlineConfig: true } },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  // Partout : règle sur mesure des server actions et interdiction de `as any`.
  {
    plugins: { local: { rules: { 'require-auth-in-actions': requireAuthInActions } } },
    rules: {
      'local/require-auth-in-actions': 'error',
      'no-restricted-syntax': ['error', NO_AS_ANY],
    },
  },
  {
    files: NEW_CODE,
    rules: {
      // ARCH-6
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-expect-error': true }],
      // SEC-5, et NO_AS_ANY répété (une règle redéfinie remplace la précédente).
      'no-restricted-syntax': ['error', NO_HEADERS_HOST, NO_AS_ANY],
      'no-restricted-imports': restrictImports(NO_LIB_HTTP),
    },
  },
  {
    files: ['app/**'],
    rules: { 'no-restricted-imports': restrictImportsWith([NO_NEXT_ROUTER], NO_LIB_HTTP) },
  },
  {
    files: ['app/**/layout.tsx'],
    rules: { 'no-restricted-imports': restrictImportsWith([NO_NEXT_ROUTER, NO_REQUEST_IN_LAYOUT], NO_LIB_HTTP) },
  },
  // Une règle redéfinie remplace la précédente : chaque bloc répète NO_LIB_HTTP (et app/ ses chemins).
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
  // Exceptions nommées (module 11, accord de l'utilisateur le 2026-12-14). Chacune vise un fichier
  // exact ; ce fichier de config est protégé par CODEOWNERS.
  // « Pas de as any » : ancien code, le store ne bouge pas (docs/conventions.md, Store Redux).
  // 4 casts connus : pages/_app.tsx:26 (1), lib/store.ts:43 (2) et :79 (1). Un nouveau cast dans un
  // autre fichier de l'ancien code reste une erreur. Seul NO_AS_ANY vise ces fichiers (hors NEW_CODE).
  {
    files: ['pages/_app.tsx', 'lib/store.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  // Server action sans requireUser() : l'ajout au panier anonyme est voulu (D9, filets panier).
  {
    files: ['features/product/server/actions.ts'],
    rules: { 'local/require-auth-in-actions': ['error', { allow: ['addToCart'] }] },
  },
];

export default config;
