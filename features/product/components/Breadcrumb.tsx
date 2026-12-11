import Link from 'next/link';
import type { CategoryLink } from '@/features/product/domain/types';

/** Fil d'Ariane : Accueil puis les catégories du produit. Server Component. */
export default function Breadcrumb({ label, homeLabel, path }: { label: string; homeLabel: string; path: CategoryLink[] }) {
  return (
    <nav className="breadcrumb" aria-label={label}>
      {/* Pas de préchargement : "/" est une page de pages/, son prefetch RSC ne se termine jamais. */}
      <Link href="/" prefetch={false}>
        {homeLabel}
      </Link>
      {path.map((c, i) => (
        <span key={i}>
          {' › '}
          <a href={c.url}>{c.label}</a>
        </span>
      ))}
    </nav>
  );
}
