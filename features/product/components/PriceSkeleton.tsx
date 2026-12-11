/**
 * Fallback du Suspense du prix : même hauteur que le prix prêt (pas de CLS). Pas de
 * data-testid="price" ici : pendant le streaming, le squelette et le prix coexistent un instant,
 * et le sélecteur du prix doit rester unique (FONC-4, CACHE-5).
 */
export default function PriceSkeleton() {
  return (
    <aside className="aside" aria-busy="true">
      <div className="price">
        <span className="skeleton" />
      </div>
    </aside>
  );
}
