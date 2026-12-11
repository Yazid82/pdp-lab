import Link from 'next/link';
import type { RecommendationView } from '@/features/product/domain/types';

type Props = {
  title: string;
  /** Recommandations lues par la page (promesse, streamée dans le Suspense). */
  recommendations: Promise<RecommendationView[]>;
};

/**
 * Recommandations, Server Component asynchrone : présentes dans le HTML initial (FONC-11, P2).
 * DTO `{code, slug, name}` seulement (SEC-2). Liens vers l'ancienne page pendant la phase
 * temporaire (D7), sans prefetch : son prefetch RSC vers pages/ ne se termine jamais.
 */
export default async function Recommendations({ title, recommendations }: Props) {
  const recos = await recommendations;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="recos" data-testid="recommendations">
        {recos.map((p) => (
          <li key={p.code}>
            <Link href={`/fr/produit/${p.slug}/${p.code}`} prefetch={false}>
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
