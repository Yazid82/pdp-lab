import 'server-only';
import { getT } from '@/shared/i18n/server';
import { getFooterMenu } from './menu.server';

/** Footer de App Router, Server Component : 6 colonnes de 4 liens et les mentions légales (FONC-8). */
export default async function Footer() {
  const [t, menu] = await Promise.all([getT(), getFooterMenu()]);
  return (
    <footer className="footer">
      <div className="container footer-grid">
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
      </div>
      <p className="container small">{t('footer.legal')}</p>
    </footer>
  );
}
