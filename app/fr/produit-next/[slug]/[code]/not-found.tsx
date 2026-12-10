import NotFound from '@/features/product/components/NotFound';

// Rendu par notFound() dans page.tsx (STAT-2, STAT-4). Le libellé est celui de l'ancienne page
// (components/NotFound.tsx), qui n'a pas de clé de traduction.
export default function ProductNotFound() {
  return <NotFound title="Produit introuvable" />;
}
