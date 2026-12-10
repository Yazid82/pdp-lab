import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { useT } from '@/lib/i18n';
export default function Description() {
  const t = useT();
  const d = useSelector((s: RootState) => s.products.current?.descriptions ?? []);
  return (
    <section><h2>{t('product.description')}</h2>
      {d.map((html: string, i: number) => <div key={i} dangerouslySetInnerHTML={{ __html: html }} />)}
    </section>
  );
}
