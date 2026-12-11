import 'server-only';
import Link from 'next/link';
import { getT } from '@/shared/i18n/server';
import { getCustomer } from '@/shared/session/server';
import { getMegaMenu } from './menu.server';
import MegaMenuToggle from './MegaMenuToggle';

/**
 * Connexion simulée (R4) : une route API, pas une page. Il faut une vraie navigation (le cookie est
 * posé puis l'API redirige), donc un <a> et non un <Link>. L'URL est construite ici parce que la
 * règle no-html-link-for-pages prend `/api/login` pour une page de pages/.
 */
function loginUrl(query: string): string {
  return `/api/login?${query}`;
}

/**
 * Header de App Router (D3), Server Component. Le nom du client est lu côté serveur : seule une
 * réponse `private` le contient (CACHE-6), jamais `account` (SEC-4). L'ancien components/Header.tsx
 * reste pour pages/ jusqu'à la bascule.
 */
export default async function Header() {
  const [t, customer, menu] = await Promise.all([getT(), getCustomer(), getMegaMenu()]);
  return (
    <header className="header">
      <div className="container header-row">
        {/* "/" est une page de pages/ : pas de prefetch RSC (il ne se termine jamais). */}
        <Link href="/" prefetch={false} className="logo">
          PDP<span>Lab</span>
        </Link>
        <MegaMenuToggle label="Produits ▾">
          <nav className="megamenu container">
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
            <a href={loginUrl('logout=1')}>{t('header.logout')}</a>
          </span>
        ) : (
          <a href={loginUrl('customer=C1')}>{t('header.login')}</a>
        )}
        {/* Compteur panier : libellé seul côté serveur (D2) ; le nombre arrive avec l'îlot de L11. */}
        <span className="cart" data-testid="cart-count">
          {t('header.cart')}
        </span>
      </div>
    </header>
  );
}
