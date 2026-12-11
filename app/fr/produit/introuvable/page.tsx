import NotFound from '@/features/product/components/NotFound';
import Header from '@/shared/ui/Header';

// Cible de la réécriture 404 de middleware.ts (D13) : le statut est posé par le middleware, cette page
// ne fait que le contenu, rendu dans le HTML. Le libellé est celui de l'ancienne page.
// Header rendu ici, pas par le layout (L18).
export default function ProductNotFoundPage() {
  return (
    <>
      {/* Titre du document (axe document-title). Pas d'export `metadata` : la réécriture 404 du
          middleware (D13) est rendue comme une page « non trouvée », sans les metadata de la page.
          React 19 place lui-même ce <title> dans le <head>. */}
      <title>Produit introuvable — PDP Lab</title>
      <Header />
      <NotFound title="Produit introuvable" />
    </>
  );
}
