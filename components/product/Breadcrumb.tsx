import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { useT } from '@/lib/i18n';
export default function Breadcrumb() {
  const t = useT();
  const path = useSelector((s: RootState) => s.products.current?.categoryPath ?? []);
  return (
    <nav className="breadcrumb"><a href="/">{t('common.home')}</a>
      {path.map((c: any, i: number) => <span key={i}> › <a href={c.url}>{c.label}</a></span>)}
    </nav>
  );
}
