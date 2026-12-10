import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { useT } from '@/lib/i18n';
export default function Attributes() {
  const t = useT();
  const attrs = useSelector((s: RootState) => s.products.current?.attributes ?? []);
  return (
    <section><h2>{t('product.attributes')}</h2>
      <table className="attrs"><tbody>
        {attrs.map((a: any) => <tr key={a.code}><th>{a.label}</th><td>{a.value} {a.unit}</td></tr>)}
      </tbody></table>
    </section>
  );
}
