import { defineConfig, devices } from '@playwright/test';

// Filets de la migration (spec §7). Le serveur est lancé à la main : npm run build && npm start.
// PDP_BASE = http://localhost:3000/fr/produit (ancienne page, défaut) ou …/fr/produit-next (nouvelle).
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
  projects: [
    { name: 'filets', testIgnore: 'after-migration/**' },
    { name: 'after-migration', testMatch: 'after-migration/**/*.spec.ts' },
  ],
});
