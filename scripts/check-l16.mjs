// Contrôles HTTP du lot L16 sur le serveur de test (port 3100) : bouton désactivé dans le squelette du
// prix (spec §6), paramètre `back` des liens de connexion, libellés traduits.
// Usage : npm run serve:test (autre terminal), puis node scripts/check-l16.mjs
const BASE = 'http://localhost:3100/fr/produit';
const PATH = '/fr/produit/coffret-coupe-moteur-pompe-1/G140804400';
let fail = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`); if (!ok) fail++; };
const get = async (url, cookie) => {
  const res = await fetch(url, { headers: cookie ? { cookie } : {}, redirect: 'manual' });
  return { res, html: await res.text() };
};
const backEnc = encodeURIComponent(PATH);

// 1. Connecté : le fallback du prix (squelette) est dans le HTML streamé, avec un bouton désactivé.
{
  const { res, html } = await get(`http://localhost:3100${PATH}`, 'customerId=C1');
  const skeleton = html.match(/<aside class="aside" aria-busy="true">[\s\S]*?<\/aside>/)?.[0] ?? '';
  check('C1 : squelette présent dans le HTML', skeleton.length > 0);
  check('C1 : bouton du squelette désactivé', /<button type="submit" disabled="">Ajouter au panier<\/button>/.test(skeleton), skeleton.slice(0, 400));
  check('C1 : champ du squelette désactivé et libellé « Quantité »', /<label for="price-skeleton-qty">Quantité<\/label><input id="price-skeleton-qty" type="number" disabled=""/.test(skeleton));
  check('C1 : lien de déconnexion avec back', html.includes(`/api/login?logout=1&amp;back=${backEnc}`));
  check('C1 : Cache-Control private', (res.headers.get('cache-control') ?? '').includes('private'));
}
// 2. Anonyme : lien de connexion avec back, réponse publique.
{
  const { res, html } = await get(`http://localhost:3100${PATH}`);
  check('anonyme : lien de connexion avec back', html.includes(`/api/login?customer=C1&amp;back=${backEnc}`));
  check('anonyme : Cache-Control public', (res.headers.get('cache-control') ?? '').startsWith('public'));
  check('anonyme : libellé Quantité traduit', html.includes('>Quantité</label>'));
}
// 3. Un en-tête x-pdp-pathname envoyé par le client est écrasé par le middleware.
{
  const res = await fetch(`http://localhost:3100${PATH}`, { headers: { 'x-pdp-pathname': 'https://evil.test' } });
  const html = await res.text();
  check('en-tête client écrasé', !html.includes('evil.test') && html.includes(`back=${backEnc}`));
}
// 4. 404 : le lien revient sur l'URL demandée.
{
  const { res, html } = await get(`${BASE}/x/NOPE`);
  check('404 : statut', res.status === 404);
  check('404 : back = chemin demandé', html.includes(`back=${encodeURIComponent('/fr/produit/x/NOPE')}`));
}
// 5. Aller-retour : /api/login renvoie bien sur la page.
{
  const res = await fetch(`http://localhost:3100/api/login?customer=C1&back=${backEnc}`, { redirect: 'manual' });
  check('/api/login redirige vers la page', res.status === 302 && res.headers.get('location') === PATH, `${res.status} ${res.headers.get('location')}`);
}
// 6 et 7. (L18) Navigation client A → recommandation B → lien de session : le retour se fait sur B, pas sur A.
// 6 : anonyme, « Se connecter ». 7 : connecté en C1, « Se déconnecter ».
// Navigateur piloté par Playwright (déjà installé) ; ce script n'est pas un filet.
{
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const countPageViews = (n) => (window.dataLayer ?? []).filter((e) => e.event === 'page_view').length > n;

  /** A → B en navigation client, puis clic sur le lien de session ; vérifie l'arrivée sur B et l'état de session. */
  const sessionRoundTrip = async (name, { cookie, linkName, expectedAfter }) => {
    const context = await browser.newContext();
    try {
      if (cookie) await context.addCookies([{ ...cookie, url: 'http://localhost:3100' }]);
      const page = await context.newPage();
      await page.goto(`http://localhost:3100${PATH}`);
      await page.waitForFunction(() => (window.dataLayer ?? []).some((e) => e.event === 'page_view')); // hydratée
      const link = page.getByTestId('recommendations').getByRole('link').first();
      const target = new URL(await link.getAttribute('href'), 'http://localhost:3100').pathname;
      const before = await page.evaluate(() => (window.dataLayer ?? []).filter((e) => e.event === 'page_view').length);
      await link.click();
      await page.waitForURL(`**${target}`);
      // page_view supplémentaire dans le même dataLayer (poussé par usePathname dans un effet) :
      // navigation client, sans rechargement (un rechargement repartirait d'un dataLayer neuf).
      const clientNav = await page
        .waitForFunction(countPageViews, before, { timeout: 5000 })
        .then(() => true, () => false);
      check(`${name} : A → B en navigation client`, clientNav && target !== PATH, target);
      // Document chargé après la redirection de /api/login (vraie navigation, pas une requête RSC).
      const arrival = page.waitForResponse((r) => r.request().isNavigationRequest() && !r.url().includes('/api/login'));
      await page.getByRole('link', { name: linkName }).click();
      const landed = new URL((await arrival).url()).pathname;
      check(`${name} : A → B → « ${linkName} » : retour sur B`, landed === target, `arrivée ${landed}, attendu ${target}`);
      const sessionOk = await page
        .getByRole('link', { name: expectedAfter })
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true, () => false);
      check(`${name} : session à jour sur B (lien « ${expectedAfter} » affiché)`, sessionOk);
    } finally {
      await context.close();
    }
  };

  try {
    await sessionRoundTrip('anonyme', { linkName: 'Se connecter (client test)', expectedAfter: 'Se déconnecter' });
    await sessionRoundTrip('C1', {
      cookie: { name: 'customerId', value: 'C1' },
      linkName: 'Se déconnecter',
      expectedAfter: 'Se connecter (client test)',
    });
  } finally {
    await browser.close();
  }
}
process.exit(fail ? 1 : 0);
