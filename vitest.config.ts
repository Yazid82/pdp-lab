import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests unitaires du code migré (domain/, server/, shared/), des outils de mesure (scripts/) et des
// règles ESLint sur mesure (eslint-rules/). Les filets e2e/ restent à Playwright.
export default defineConfig({
  // tsconfig garde `jsx: preserve` (Next compile lui-même) : les tests composant (*.test.tsx) ont
  // besoin que vitest transforme le JSX avec le runtime automatique de React.
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      // `server-only` n'est pas un paquet installé (H9) : Next le résout en interne. Hors de Next,
      // on le remplace par un module vide pour pouvoir tester les fichiers serveur.
      'server-only': fileURLToPath(new URL('./vitest.server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['{app,features,shared}/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts', 'eslint-rules/**/*.test.ts'],
  },
});
