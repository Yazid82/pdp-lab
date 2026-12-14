// Tests de mutation (module 10) : uniquement la logique pure du domaine et la politique de cache.
// `npm run mutation` sort en code 1 sous 80 % (thresholds.break). Volontairement hors de `npm run check`.
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.ts' },
  coverageAnalysis: 'perTest',
  mutate: [
    'features/*/domain/**/*.ts',
    '!features/*/domain/**/*.test.ts',
    '!features/*/domain/**/types.ts',
    'shared/http/cacheControl.ts',
  ],
  reporters: ['clear-text', 'progress', 'html'],
  htmlReporter: { fileName: 'reports/mutation/mutation.html' },
  thresholds: { high: 90, low: 80, break: 80 },
  tempDirName: '.stryker-tmp',
};

export default config;
