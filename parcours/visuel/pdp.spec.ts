// Régression visuelle de la PDP (module 13, lot V2) : une capture pleine page par cas (anonyme, C1,
// produit en rupture) et par largeur (375, 768, 1280 px), comparée à la référence Linux.
// Masques : aucun. Mesure du 2026-12-16 : chaque combinaison chargée deux fois dans un contexte neuf
// donne deux captures identiques au pixel près, une fois attendus le prix (product_loaded), les
// recommandations (Suspense) et les images. Si un élément variable apparaît, le masquer ici (option
// `mask`) plutôt que d'augmenter la tolérance.
// Les outils viennent des filets (e2e/helpers.ts, non modifié).
import { expect, test, type Page } from '@playwright/test';
import { OUT_OF_STOCK, pdpUrl, setCookies, waitReady } from '../../e2e/helpers';

test.skip(process.platform !== 'linux', 'références Linux uniquement : lancer dans le conteneur Playwright (CI)');

const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
] as const;

const CASES = [
  { name: 'anonyme', url: pdpUrl(), cookie: '' },
  { name: 'c1', url: pdpUrl(), cookie: 'customerId=C1' },
  { name: 'rupture', url: pdpUrl(OUT_OF_STOCK.slug, OUT_OF_STOCK.code), cookie: '' },
] as const;

/** Page stable : prix connu, recommandations affichées, toutes les images chargées. */
async function waitStable(page: Page): Promise<void> {
  await waitReady(page);
  await expect(page.getByTestId('recommendations')).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Array.from(document.images).every((img) => img.complete && img.naturalWidth > 0),
        ),
      { message: 'images chargées' },
    )
    .toBe(true);
}

for (const c of CASES) {
  for (const vp of VIEWPORTS) {
    test.describe(`${c.name} ${vp.width} × ${vp.height}`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test(`VISUEL : PDP ${c.name} à ${vp.width} px identique à la référence`, async ({ page, context }) => {
        if (c.cookie) await setCookies(context, c.cookie);
        await page.goto(c.url);
        await waitStable(page);
        await expect(page).toHaveScreenshot(`pdp-${c.name}-${vp.width}.png`, { fullPage: true });
      });
    });
  }
}
