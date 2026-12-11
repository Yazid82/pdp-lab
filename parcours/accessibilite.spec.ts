// Accessibilité (docs/audit-tests.md, R10 à R13 ; docs/conventions.md, section Accessibilité) :
// audit axe (WCAG 2 A et AA) sur les états principaux de la PDP, puis navigation au clavier.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { addToCart, BASE, pdpUrl, setCookies, waitHydrated, waitReady } from '../e2e/helpers';

/** Violations axe, une ligne par nœud : `règle (impact) : sélecteur — aide`. */
async function axeViolations(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id} (${v.impact}) : ${n.target.join(' ')} — ${v.help}`));
}

const menuButton = (page: Page) => page.getByRole('button', { name: 'Produits ▾' });

test.describe('A11Y-AXE : aucune violation WCAG A/AA', () => {
  test('PDP anonyme', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    expect(await axeViolations(page)).toEqual([]);
  });

  test('PDP connectée (C1)', async ({ page, context }) => {
    await setCookies(context, 'customerId=C1');
    await page.goto(pdpUrl());
    await waitReady(page);
    expect(await axeViolations(page)).toEqual([]);
  });

  test('méga-menu ouvert', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await axeViolations(page)).toEqual([]);
  });

  test('erreur de champ affichée', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    await addToCart(page, '0');
    await expect(page.getByLabel('Quantité')).toHaveAttribute('aria-invalid', 'true');
    expect(await axeViolations(page)).toEqual([]);
  });

  test('page 404', async ({ page }) => {
    await page.goto(`${BASE}/x/NOPE`);
    await waitHydrated(page);
    expect(await axeViolations(page)).toEqual([]);
  });
});

// Bonnes pratiques (hors WCAG, pas d'audit axe bloquant) : chaque zone de navigation a un nom.
test('A11Y-NAV : les deux zones de navigation sont nommées', async ({ page }) => {
  await page.goto(pdpUrl());
  await waitReady(page);
  await expect(page.getByRole('navigation', { name: 'Fil d’Ariane' })).toBeVisible();
  await menuButton(page).click();
  await expect(page.getByRole('banner').getByRole('navigation', { name: 'Menu des produits' })).toBeVisible();
});

/** Appuie sur Tab jusqu'à ce que `target` ait le focus (au plus `max` fois). */
async function tabTo(page: Page, target: Locator, max = 40): Promise<void> {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`élément non atteint au clavier après ${max} Tab`);
}

const isFocused = (target: Locator) => target.evaluate((el) => el === document.activeElement);

test.describe('A11Y-CLAVIER', () => {
  test('méga-menu : Tab, Entrée ouvre, Tab entre dans le menu, Échap ferme et rend le focus', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    const button = menuButton(page);
    await tabTo(page, button);
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    await page.keyboard.press('Tab');
    const firstLink = page.getByRole('banner').getByRole('navigation').getByRole('link').first();
    expect(await isFocused(firstLink)).toBe(true);

    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(await isFocused(button)).toBe(true);
  });

  test('galerie et ajout au panier atteignables et utilisables au clavier, focus visible', async ({ page }) => {
    await page.goto(pdpUrl());
    await waitReady(page);
    const thumb = page.getByTestId('gallery-thumb').nth(2);
    await tabTo(page, thumb);
    expect(await thumb.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('img', { name: /^Vue \d+$/ })).toHaveAccessibleName('Vue 3');

    await tabTo(page, page.getByLabel('Quantité'));
    const submit = page.getByRole('button', { name: 'Ajouter au panier' });
    await tabTo(page, submit);
    expect(await submit.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  });
});
