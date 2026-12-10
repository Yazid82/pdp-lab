import Link from 'next/link';
import type { CategoryLink } from '@/features/product/domain/types';

/** Fil d'Ariane : Accueil puis les catégories du produit. Server Component. */
export default function Breadcrumb({ homeLabel, path }: { homeLabel: string; path: CategoryLink[] }) {
  return (
    <nav className="breadcrumb">
      <Link href="/">{homeLabel}</Link>
      {path.map((c, i) => (
        <span key={i}>
          {' › '}
          <a href={c.url}>{c.label}</a>
        </span>
      ))}
    </nav>
  );
}
