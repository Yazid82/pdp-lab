import type { ReactNode } from 'react';
import Header from '@/shared/ui/Header';
import Footer from '@/shared/ui/Footer';
import StoreProvider from '@/shared/ui/StoreProvider';

// Layout de la route temporaire : Header et Footer serveur autour de la PDP, sous le Provider du
// store client (préchargement vide, spec §5). Les Server Components passent en children.
export default function ProductNextLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <Header />
      {children}
      <Footer />
    </StoreProvider>
  );
}
