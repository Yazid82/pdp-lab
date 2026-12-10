/** Fallback du Suspense du prix : même hauteur que le prix prêt (pas de CLS). */
export default function PriceSkeleton() {
  return (
    <aside className="aside" aria-busy="true">
      <div className="price" data-testid="price">
        <span className="skeleton" />
      </div>
    </aside>
  );
}
