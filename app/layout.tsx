import type { ReactNode } from 'react';
import '@/styles/globals.css';

// Layout racine de App Router. Le CSS global est aussi chargé par pages/_app (R6, jusqu'à la bascule).
// dataLayer est créé avant tout script, comme dans pages/_document.tsx (cadrage M5).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link rel="icon" href="data:," />
        <script dangerouslySetInnerHTML={{ __html: 'window.dataLayer = window.dataLayer || [];' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
