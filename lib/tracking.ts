import Router from 'next/router';
declare global { interface Window { dataLayer: any[] } }
export function push(event: string, data: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  (window.dataLayer ||= []).push({ event, ...data });
}
export function startPageTracking() {
  push('page_view', { path: location.pathname });
  Router.events.on('routeChangeComplete', (url: string) => push('page_view', { path: url }));
}
