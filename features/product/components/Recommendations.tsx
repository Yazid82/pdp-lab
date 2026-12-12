import Link from 'next/link';
import { productPath } from '@/features/product/domain/canonical';
import type { RecommendationView } from '@/features/product/domain/types';

type Props = {
  title: string;
  /** Recommandations lues par la page (promesse, streamée dans le Suspense). */
  recommendations: Promise<RecommendationView[]>;
};

/**
 * Recommandations, Server Component asynchrone : présentes dans le HTML initial (FONC-11, P2).
 * DTO `{code, slug, name}` seulement (SEC-2). Liens construits par `productPath` (même règle que le
 * middleware et la page) vers `/fr/produit/…` (D7), servie par app/
 * depuis la bascule (L17a) : le prefetch RSC est de nouveau possible.
 */
export default async function Recommendations({ title, recommendations }: Props) {
  const recos = await recommendations;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="recos" data-testid="recommendations">
        {recos.map((p) => (
          <li key={p.code}>
            <Link href={productPath(p.slug, p.code)}>
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
