import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Tests e2e ajoutés après la migration (docs/audit-tests.md). Les filets de e2e/ restent figés avec
// leur config (playwright.config.ts à la racine) ; ces tests réutilisent e2e/helpers.ts en import,
// sans le modifier. Dossier `parcours/` et non `tests/e2e/`, fichier `parcours.config.ts` et non
// `playwright.config.ts` : les règles deny `Edit(./e2e/**)` et `Edit(./playwright.config.ts)` de
// .claude/settings.json s'appliquent aussi à `tests/e2e/` et à tout fichier de ce nom (docs/architecture.md).
//
// Serveur de production dédié sur le port 3100, toujours rebuildé (reuseExistingServer: false) : une
// casse volontaire doit être testée sur un build qui la contient. Le port 3100 doit donc être libre.
const PORT = 3100;
const ROOT = join(__dirname, '..'); // projet en CommonJS : pas de import.meta
process.env.PDP_BASE ??= `http://localhost:${PORT}/fr/produit`;

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  // Régression visuelle : sa propre config (visuel/visuel.config.ts), lancée dans le conteneur Playwright.
  testIgnore: 'visuel/**',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  outputDir: join(ROOT, 'test-results', 'parcours'),
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: {
    command: `npm run build && npm start -- -p ${PORT}`,
    cwd: ROOT,
    url: `http://localhost:${PORT}/fr/produit/coffret-coupe-moteur-pompe-1/G140804400`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
