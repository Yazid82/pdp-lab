// Tracking du code migré : un simple push dans window.dataLayer (créé par app/layout.tsx).
// Pas de Router.events : le page_view de App Router passe par usePathname (L15).
// lib/tracking.ts reste pour pages/ jusqu'à la bascule.
export function push(event: string, data: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  const w: Window & { dataLayer?: unknown[] } = window;
  (w.dataLayer ||= []).push({ event, ...data });
}
