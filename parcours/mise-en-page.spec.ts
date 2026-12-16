// Mise en page de la PDP (module 13, lot V1 ; écarts 1, 2, 3 et 10 de docs/revue-visuelle-pdp.md).
// Build de production sur le port 3100 (parcours.config.ts), trois tailles d'écran × trois cas.
// Chaque vérification attend que la page soit prête (prix connu) et que les images de la galerie
// soient chargées : la hauteur de l'image principale décide de ce qui tient dans l'écran.
// Variante « images en erreur » (MEP-1 à MEP-4) : les requêtes d'images sont interrompues. C'est la
// situation de la revue visuelle (picsum bloqué) : une image cassée faisait déborder la page (écarts 1 à 3).
// Les outils viennent des filets (e2e/helpers.ts, non modifié).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { OUT_OF_STOCK, pdpUrl, setCookies, waitReady } from '../e2e/helpers';

const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
] as const;

const CASES = [
  { name: 'anonyme', url: pdpUrl(), cookie: '' },
  { name: 'C1', url: pdpUrl(), cookie: 'customerId=C1' },
  { name: 'rupture', url: pdpUrl(OUT_OF_STOCK.slug, OUT_OF_STOCK.code), cookie: '' },
] as const;

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const cartButton = (page: Page) => page.getByRole('button', { name: 'Ajouter au panier' });

/** Toutes les images de la galerie (principale et vignettes) sont chargées et décodées. */
async function waitGalleryImages(page: Page): Promise<void> {
  const mainImage = page.getByRole('img', { name: /^Vue \d+$/ });
  await expect(mainImage).toBeVisible();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('main img'));
          return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
        }),
      { message: 'images de la galerie chargées' },
    )
    .toBe(true);
}

/** Toutes les images de la galerie ont fini en erreur (aucune n'est décodée). */
async function waitGalleryImagesBroken(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('main img'));
          return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth === 0);
        }),
      { message: 'images de la galerie en erreur' },
    )
    .toBe(true);
}

/** Boîte de l'élément dans la fenêtre : entièrement visible horizontalement ? */
async function fitsHorizontally(locator: Locator): Promise<{ left: number; right: number; viewport: number }> {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, viewport: window.innerWidth };
  });
}

/** Nombre de lignes occupées par le texte de l'élément. */
async function lineCount(locator: Locator): Promise<number> {
  return locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = new Set(Array.from(range.getClientRects(), (r) => Math.round(r.top)));
    return tops.size;
  });
}

const IMAGES = ['chargées', 'en erreur'] as const;

for (const c of CASES) {
  for (const vp of VIEWPORTS) {
    for (const images of IMAGES) {
      test.describe(`${c.name} ${vp.width} × ${vp.height}, images ${images}`, () => {
        test.use({ viewport: { width: vp.width, height: vp.height } });

        test.beforeEach(async ({ page, context }) => {
          if (c.cookie) await setCookies(context, c.cookie);
          if (images === 'en erreur') await page.route('**/img/produits/**', (route) => route.abort());
          await page.goto(c.url);
          await waitReady(page);
          if (images === 'chargées') await waitGalleryImages(page);
          else await waitGalleryImagesBroken(page);
        });

        test('MEP-1 : aucun débordement horizontal (largeur de la page ≤ largeur de l’écran)', async ({ page }) => {
          const { scrollWidth, innerWidth } = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
          }));
          expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
        });

        test('MEP-2 : titre du produit entièrement visible', async ({ page }) => {
          const h1 = title(page);
          await expect(h1).toBeVisible();
          const box = await fitsHorizontally(h1);
          expect(box.left).toBeGreaterThanOrEqual(0);
          expect(box.right).toBeLessThanOrEqual(box.viewport);
          // Texte non tronqué dans sa propre boîte (overflow caché, mot trop long).
          const clipped = await h1.evaluate((el) => el.scrollWidth > el.clientWidth);
          expect(clipped).toBe(false);
        });

        test('MEP-3 : bouton « Ajouter au panier » entièrement visible', async ({ page }) => {
          const button = cartButton(page);
          if (vp.width === 375 && images === 'chargées') {
            // 375 × 667, images chargées : visible dès l'arrivée, sans défiler.
            expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
          } else {
            await button.scrollIntoViewIfNeeded();
          }
          await expect(button).toBeInViewport({ ratio: 1 });
          const box = await fitsHorizontally(button);
          expect(box.right).toBeLessThanOrEqual(box.viewport);
          expect(await lineCount(button)).toBe(1);
        });

        test('MEP-4 : le focus clavier d’une vignette ne fait pas défiler la page en largeur (écart 3)', async ({ page }) => {
          const thumbs = page.getByRole('button', { name: /^Afficher la vue \d+$/ });
          await expect(thumbs).toHaveCount(6);
          for (let k = 0; k < 6; k++) {
            await thumbs.nth(k).focus();
            expect(await page.evaluate(() => window.scrollX), `vignette ${k + 1}`).toBe(0);
            const box = await fitsHorizontally(thumbs.nth(k));
            expect(box.left, `vignette ${k + 1}`).toBeGreaterThanOrEqual(0);
            expect(box.right, `vignette ${k + 1}`).toBeLessThanOrEqual(box.viewport);
          }
        });

        // MEP-5 et MEP-6 ne dépendent pas des images : seulement avec les images chargées.
        if (images === 'chargées')
          test('MEP-5 : libellé « Quantité » aligné sur son champ (écart 10)', async ({ page }) => {
            // Écart entre le centre vertical du texte du libellé et celui du champ.
            const gap = await page.getByLabel('Quantité').evaluate((input) => {
              const label = (input as HTMLInputElement).labels?.[0];
              if (!label) return Number.POSITIVE_INFINITY;
              // Texte du libellé (et non sa boîte, qui peut être étirée à la hauteur du champ).
              const text = document.createRange();
              text.selectNodeContents(label);
              const t = text.getBoundingClientRect();
              const r = input.getBoundingClientRect();
              return Math.abs(t.top + t.height / 2 - (r.top + r.height / 2));
            });
            expect(gap).toBeLessThanOrEqual(2);
          });

        if (images === 'chargées')
          test('MEP-6 : liens et boutons du header sur une seule ligne (écart 10)', async ({ page }) => {
            const banner = page.getByRole('banner');
            const headerItems = banner.getByRole('link').or(banner.getByRole('button')).filter({ visible: true });
            const n = await headerItems.count();
            expect(n).toBeGreaterThan(0);
            for (let k = 0; k < n; k++) {
              const item = headerItems.nth(k);
              expect(await lineCount(item), (await item.textContent()) ?? '').toBe(1);
            }
          });
      });
    }
  }
}
