import { useEffect } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { api } from '@/lib/http';
import { useT } from '@/lib/i18n';
export default function Recommendations() {
  const t = useT();
  const dispatch = useDispatch();
  const code = useSelector((s: RootState) => s.products.current?.code);
  const recos = useSelector((s: RootState) => s.products.recommendations);
  useEffect(() => {
    if (code) api<any[]>(`/api/recommendations?code=${code}`).then((r) => dispatch({ type: 'SET_RECOMMENDATIONS', payload: r }));
  }, [code]);
  return (
    <section><h2>{t('product.recommendations')}</h2>
      <ul className="recos" data-testid="recommendations">
        {recos.map((p: any) => <li key={p.code}><Link href={`/fr/produit/${p.slug}/${p.code}`}>{p.name}</Link></li>)}
      </ul>
    </section>
  );
}
