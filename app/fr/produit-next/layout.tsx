import type { ReactNode } from 'react';
import Header from '@/shared/ui/Header';
import Footer from '@/shared/ui/Footer';

// Layout de la route temporaire : Header et Footer serveur autour de la PDP.
export default function ProductNextLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}
