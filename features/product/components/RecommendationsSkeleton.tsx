/** Fallback du Suspense des recommandations : hauteur fixe, pas de saut de mise en page (CLS). */
export default function RecommendationsSkeleton({ title }: { title: string }) {
  return (
    <section aria-busy="true">
      <h2>{title}</h2>
      <div style={{ minHeight: 48 }} />
    </section>
  );
}
