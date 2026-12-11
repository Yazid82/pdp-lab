import NotFound from '@/features/product/components/NotFound';
import Header from '@/shared/ui/Header';

// Cible de la réécriture 404 de middleware.ts (D13) : le statut est posé par le middleware, cette page
// ne fait que le contenu, rendu dans le HTML. Le libellé est celui de l'ancienne page.
// Header rendu ici, pas par le layout (L18).
export default function ProductNotFoundPage() {
  return (
    <>
      <Header />
      <NotFound title="Produit introuvable" />
    </>
  );
}
