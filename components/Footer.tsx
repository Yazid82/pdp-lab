import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { useT } from '@/lib/i18n';

export default function Footer() {
  const t = useT();
  const categories = useSelector((s: RootState) => s.menus.categories);
  return (
    <footer className="footer">
      <div className="container footer-grid">
        {categories.slice(0, 6).map((c: any) => (
          <div key={c.id}><strong>{c.label}</strong>
            <ul>{c.children.slice(0, 4).map((x: any) => <li key={x.id}><a href={x.url}>{x.label}</a></li>)}</ul>
          </div>
        ))}
      </div>
      <p className="container small">{t('footer.legal')}</p>
    </footer>
  );
}
