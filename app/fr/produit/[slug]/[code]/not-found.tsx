import NotFound from '@/features/product/components/NotFound';

// Rendu par notFound() dans page.tsx : filet de sécurité seulement, le 404 est décidé par middleware.ts
// (D13), qui réécrit vers /fr/produit/introuvable. Le libellé est celui de l'ancienne page.
// Pas de Header ici (L18) : Next sérialise ce composant dans le payload RSC de chaque PDP, et le Header
// y serait envoyé deux fois (+7,5 Ko mesurés).
export default function ProductNotFound() {
  return <NotFound title="Produit introuvable" />;
}
