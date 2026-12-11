import 'server-only';
import Link from 'next/link';
import { headers } from 'next/headers';
import { loginHref, PATHNAME_HEADER } from '@/shared/http/backPath';
import { getT } from '@/shared/i18n/server';
import { getCustomer } from '@/shared/session/server';
import { getMegaMenu } from './menu.server';
import MegaMenuToggle from './MegaMenuToggle';
import CartCount from './CartCount';

/*
 * Connexion simulée (R4) : une route API, pas une page. Il faut une vraie navigation (le cookie est
 * posé puis l'API redirige), donc un <a> et non un <Link>. L'URL est construite par loginHref parce
 * que la règle no-html-link-for-pages prend `/api/login` pour une page de pages/. Le paramètre `back`
 * ramène sur la page en cours (L16) : le layout ne connaît pas le chemin, middleware.ts le transmet
 * dans un en-tête de requête.
 */

/**
 * Lance les lectures du Header sans les attendre (motif « preload », L18). Le Header est rendu par la
 * page, après ses propres lectures : sans ce préchargement, menu et client seraient lus en série.
 * Toutes ces fonctions sont mises en cache par requête (`cache` de React).
 */
export function preloadHeader(): void {
  void getT();
  void getCustomer();
  void getMegaMenu();
}

/**
 * Header de App Router (D3), Server Component, rendu par chaque page et pas par le layout (L18) : un
 * layout n'est pas rejoué lors d'une navigation client, et `back` doit suivre la page courante.
 * Le nom du client est lu côté serveur : seule une réponse `private` le contient (CACHE-6), jamais
 * `account` (SEC-4). L'ancien components/Header.tsx reste pour l'accueil (pages/).
 */
export default async function Header() {
  const [t, customer, menu, requestHeaders] = await Promise.all([getT(), getCustomer(), getMegaMenu(), headers()]);
  const back = requestHeaders.get(PATHNAME_HEADER);
  return (
    <header className="header">
      <div className="container header-row">
        {/* "/" est une page de pages/ : pas de prefetch RSC (il ne se termine jamais). */}
        <Link href="/" prefetch={false} className="logo">
          PDP<span>Lab</span>
        </Link>
        <MegaMenuToggle label="Produits ▾">
          <nav className="megamenu container" aria-label={t('header.megamenu')}>
            {menu.map((column) => (
              <div key={column.id}>
                <strong>{column.label}</strong>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.id}>
                      <a href={link.url}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </MegaMenuToggle>
        <div className="spacer" />
        {customer ? (
          <span>
            {`${t('header.hello')} ${customer.name} · `}
            <a href={loginHref('logout=1', back)}>{t('header.logout')}</a>
          </span>
        ) : (
          <a href={loginHref('customer=C1', back)}>{t('header.login')}</a>
        )}
        {/* Compteur panier : îlot, libellé seul côté serveur, nombre lu du cookie après l'hydratation (D2). */}
        <CartCount label={t('header.cart')} />
      </div>
    </header>
  );
}
