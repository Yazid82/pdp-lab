import type { ReactNode } from 'react';

// Layout racine minimal de App Router (L1). Il sera enrichi (styles, dataLayer) dans les lots suivants.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
