import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Régression visuelle de la PDP (module 13, lot V2). Lancée par `npm run e2e:visuel`, uniquement sous
// Linux dans l'image Docker Playwright (job `visual` de ci.yml, workflow visuel-references.yml) :
// le rendu des polices diffère d'un système à l'autre, donc les références (-linux.png) ne sont jamais
// produites ni comparées sur un Mac (les tests s'y sautent, voir pdp.spec.ts).
// Exclue de parcours.config.ts (testIgnore) : le job e2e tourne hors conteneur.
//
// Serveur de production dédié sur le port 3100, toujours rebuildé, comme parcours.config.ts.
const PORT = 3100;
const ROOT = join(__dirname, '..', '..'); // projet en CommonJS : pas de import.meta
process.env.PDP_BASE ??= `http://localhost:${PORT}/fr/produit`;

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  outputDir: join(ROOT, 'test-results', 'visuel'),
  reporter: [['list']],
  // Références versionnées à côté des tests ; une seule par cas et largeur, suffixée par la plateforme.
  snapshotPathTemplate: '{testDir}/__references__/{arg}-{platform}{ext}',
  // En CI, une référence absente fait échouer le test sans en écrire une : seul le workflow
  // visuel-references.yml (--update-snapshots=all) les produit.
  updateSnapshots: process.env.CI ? 'none' : 'missing',
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css' },
  },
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
