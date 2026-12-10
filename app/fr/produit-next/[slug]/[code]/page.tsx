import 'server-only';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { parseProductParams } from '@/features/product/server/params';
import { Suspense } from 'react';
import { getPrice, getProduct } from '@/features/product/server/product';
import PriceBlock from '@/features/product/components/PriceBlock';
import PriceSkeleton from '@/features/product/components/PriceSkeleton';
import { getT } from '@/shared/i18n/server';
import Breadcrumb from '@/features/product/components/Breadcrumb';
import ProductHeading from '@/features/product/components/ProductHeading';
import Description from '@/features/product/components/Description';
import Attributes from '@/features/product/components/Attributes';

type Props = { params: Promise<{ slug: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = parseProductParams(await params);
  const product = parsed ? await getProduct(parsed.code) : null;
  return product ? { title: `${product.name} — PDP Lab` } : {};
}

// Route temporaire de la PDP. Rendu dynamique à chaque requête ; le Cache-Control et le 404 sont
// décidés par middleware.ts (D1, D13). La redirection de slug est décidée ici, avant tout Suspense
// (STAT-5) ; notFound() reste un filet de sécurité.
export default async function ProductPage({ params }: Props) {
  await connection();
  const parsed = parseProductParams(await params);
  if (!parsed) notFound();

  const [product, t] = await Promise.all([getProduct(parsed.code), getT()]);
  if (!product) notFound();
  if (parsed.slug !== product.slug) redirect(`/fr/produit-next/${product.slug}/${product.code}`); // STAT-3, D7, D10

  const priceLabels = {
    ht: t('product.priceHT'),
    yourPrice: t('product.yourPrice'),
    inStock: t('product.stock'),
    outOfStock: t('product.outOfStock'),
  };

  return (
    <main className="container">
      <Breadcrumb homeLabel={t('common.home')} path={product.categoryPath} />
      <div className="pdp">
        <div />
        <div>
          <ProductHeading name={product.name} brand={product.brand} code={product.code} />
          <Suspense fallback={<PriceSkeleton />}>
            <PriceBlock price={getPrice(product.code, null)} labels={priceLabels} />
          </Suspense>
        </div>
      </div>
      <Description title={t('product.description')} descriptions={product.descriptions} />
      <Attributes title={t('product.attributes')} attributes={product.attributes} />
    </main>
  );
}
