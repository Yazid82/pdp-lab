import 'server-only';
import { cookies } from 'next/headers';
import { isCustomer } from '@/shared/http/cacheControl';

// Page minimale de l'investigation D1 (L1) : elle lit cookies(), donc la route est dynamique.
// Le Cache-Control est posé par middleware.ts. Le contenu réel arrive à partir de L6.
// `import 'server-only'` vérifie H9 : l'alias interne de Next suffit, sans paquet à installer.
export default async function ProductPage({ params }: { params: Promise<{ slug: string; code: string }> }) {
  const { code } = await params;
  const store = await cookies();
  const connected = isCustomer(store.get('customerId')?.value);
  return (
    <main>
      <h1>PDP {code}</h1>
      <p>{connected ? 'connecté' : 'anonyme'}</p>
    </main>
  );
}
