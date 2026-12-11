import NotFound from '@/features/product/components/NotFound';

// Cible de la réécriture 404 de middleware.ts (D13) : le statut est posé par le middleware, cette page
// ne fait que le contenu, rendu dans le HTML. Le libellé est celui de l'ancienne page.
export default function ProductNotFoundPage() {
  return <NotFound title="Produit introuvable" />;
}
