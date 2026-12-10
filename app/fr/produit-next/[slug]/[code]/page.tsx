import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { parseProductParams } from '@/features/product/server/params';
import { getProduct } from '@/features/product/server/product';

type Props = { params: Promise<{ slug: string; code: string }> };

// Route temporaire de la PDP. Rendu dynamique à chaque requête ; le Cache-Control est posé par
// middleware.ts (D1). Les statuts (404, redirection) sont décidés ici, avant tout Suspense (STAT-5).
export default async function ProductPage({ params }: Props) {
  await connection();
  const parsed = parseProductParams(await params);
  if (!parsed) notFound(); // STAT-4 : code hors schéma, aucun appel au backend

  const product = await getProduct(parsed.code);
  if (!product) notFound(); // STAT-2
  if (parsed.slug !== product.slug) redirect(`/fr/produit-next/${product.slug}/${product.code}`); // STAT-3, D7, D10

  return (
    <main className="container">
      <h1>{product.name}</h1>
    </main>
  );
}
