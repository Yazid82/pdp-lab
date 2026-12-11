import type { ReactNode } from 'react';
import Footer from '@/shared/ui/Footer';
import StoreProvider from '@/shared/ui/StoreProvider';
import PageViewTracker from '@/shared/ui/PageViewTracker';

// Layout de la PDP : Footer serveur sous le Provider du store client (préchargement vide, spec §5).
// Les Server Components passent en children. PageViewTracker pousse page_view après l'hydratation (TRACK-1).
// L18 : le Header n'est plus ici mais dans chaque page (page.tsx, not-found.tsx, introuvable) : un layout
// n'est pas rejoué lors d'une navigation client, et le lien de connexion doit revenir sur la page courante.
export default function ProductLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <PageViewTracker />
      {children}
      <Footer />
    </StoreProvider>
  );
}
