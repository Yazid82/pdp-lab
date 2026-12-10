import { defineConfig, devices } from '@playwright/test';

// Filets de la migration (spec §7). Playwright lance lui-même un serveur de production dédié sur le
// port 3100 (build + start), distinct du serveur manuel sur 3000.
// PDP_BASE = http://localhost:3100/fr/produit (ancienne page, défaut) ou …/fr/produit-next (nouvelle).
// e2e/helpers.ts garde 3000 par défaut (filet non modifiable) : on fixe ici la base sur le port 3100.
const PORT = 3100;
process.env.PDP_BASE ??= `http://localhost:${PORT}/fr/produit`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  webServer: {
    command: `npm run build && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/fr/produit-next/x/G140804400`,
    // Un serveur déjà présent sur 3100 est réutilisé (pas de rebuild) ; en CI, toujours un neuf.
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
  projects: [
    { name: 'filets', testIgnore: 'after-migration/**' },
    { name: 'after-migration', testMatch: 'after-migration/**/*.spec.ts' },
  ],
});
