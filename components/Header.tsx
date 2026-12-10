import Link from 'next/link';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { useT } from '@/lib/i18n';

export default function Header() {
  const t = useT();
  const router = useRouter();
  const dispatch = useDispatch();
  const menu = useSelector((s: RootState) => s.header.menuProducts);
  const open = useSelector((s: RootState) => s.header.open);
  const user = useSelector((s: RootState) => s.root.user.current);
  const count = useSelector((s: RootState) => s.root.cart.count);
  const back = encodeURIComponent(router.asPath);

  return (
    <header className="header">
      <div className="container header-row">
        <Link href="/" className="logo">PDP<span>Lab</span></Link>
        <button className="menu-btn" onClick={() => dispatch({ type: 'TOGGLE_MENU' })}>Produits ▾</button>
        <div className="spacer" />
        {user ? (
          <span>{t('header.hello')} {user.name} · <a href={`/api/login?logout=1&back=${back}`}>{t('header.logout')}</a></span>
        ) : (
          <a href={`/api/login?customer=C1&back=${back}`}>{t('header.login')}</a>
        )}
        <span className="cart" data-testid="cart-count">{t('header.cart')} ({count})</span>
      </div>
      {open && (
        <nav className="megamenu container">
          {menu.map((l1: any) => (
            <div key={l1.id}>
              <strong>{l1.label}</strong>
              <ul>{l1.children.slice(0, 5).map((l2: any) => <li key={l2.id}><a href={l2.url}>{l2.label}</a></li>)}</ul>
            </div>
          ))}
        </nav>
      )}
    </header>
  );
}
