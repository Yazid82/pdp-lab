import 'server-only';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { parseProductParams } from '@/features/product/server/params';
import { addToCart } from '@/features/product/server/actions';
import { getMedias, getPrice, getProduct, getRecommendations } from '@/features/product/server/product';
import Gallery from '@/features/product/components/Gallery';
import Recommendations from '@/features/product/components/Recommendations';
import RecommendationsSkeleton from '@/features/product/components/RecommendationsSkeleton';
import { getT } from '@/shared/i18n/server';
import { getCustomer } from '@/shared/session/server';
import type { PriceView } from '@/features/product/domain/types';
import PriceBlock from '@/features/product/components/PriceBlock';
import PriceSkeleton from '@/features/product/components/PriceSkeleton';
import Breadcrumb from '@/features/product/components/Breadcrumb';
import ProductHeading from '@/features/product/components/ProductHeading';
import Description from '@/features/product/components/Description';
import Attributes from '@/features/product/components/Attributes';
import Header, { preloadHeader } from '@/shared/ui/Header';

type Props = { params: Promise<{ slug: string; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = parseProductParams(await params);
  const product = parsed ? await getProduct(parsed.code) : null;
  return product ? { title: `${product.name} — PDP Lab` } : {};
}

/**
 * Prix du visiteur : public en anonyme, personnalisé pour le client du cookie (FONC-3, FONC-4).
 * Non attendu par la page : il est streamé dans le Suspense du prix. Seul un client connecté reçoit
 * un prix personnalisé, et sa réponse est `private, no-store` (middleware, CACHE-3, CACHE-5).
 */
async function priceFor(code: string): Promise<PriceView | null> {
  const customer = await getCustomer();
  return getPrice(code, customer?.id ?? null);
}

// Route temporaire de la PDP. Rendu dynamique à chaque requête ; le Cache-Control et le 404 sont
// décidés par middleware.ts (D1, D13). La redirection de slug est décidée ici, avant tout Suspense
// (STAT-5) ; notFound() reste un filet de sécurité.
export default async function ProductPage({ params }: Props) {
  await connection();
  const parsed = parseProductParams(await params);
  if (!parsed) notFound();
  preloadHeader(); // L18 : menu, client et traductions lus en parallèle du produit

  // La galerie est au-dessus de la ligne de flottaison : ses médias sont lus en parallèle du produit.
  const [product, t, medias] = await Promise.all([getProduct(parsed.code), getT(), getMedias(parsed.code)]);
  if (!product) notFound();
  if (parsed.slug !== product.slug) redirect(`/fr/produit/${product.slug}/${product.code}`); // STAT-3, D10 (URL finale depuis L17a)

  const priceLabels = {
    ht: t('product.priceHT'),
    yourPrice: t('product.yourPrice'),
    inStock: t('product.stock'),
    outOfStock: t('product.outOfStock'),
  };
  const cartLabels = {
    quantity: t('product.quantity'),
    submit: t('product.addToCart'),
    notFound: t('cart.error.notFound'),
    network: t('cart.error.network'),
  };

  // Header rendu par la page, pas par le layout (L18) : il est rejoué à chaque navigation client entre
  // deux PDP, donc le lien de connexion revient sur la page courante.
  return (
    <>
      <Header />
      <main className="container">
        <Breadcrumb label={t('product.breadcrumb')} homeLabel={t('common.home')} path={product.categoryPath} />
        <div className="pdp">
          <Gallery medias={medias} thumbLabel={t('product.gallery.thumb')} />
          <div>
            <ProductHeading name={product.name} brand={product.brand} code={product.code} />
            <Suspense fallback={<PriceSkeleton labels={cartLabels} />}>
              <PriceBlock
                code={product.code}
                price={priceFor(product.code)}
                labels={priceLabels}
                addToCart={addToCart}
                cartLabels={cartLabels}
              />
            </Suspense>
          </div>
        </div>
        <Description title={t('product.description')} descriptions={product.descriptions} />
        <Attributes title={t('product.attributes')} attributes={product.attributes} />
        <Suspense fallback={<RecommendationsSkeleton title={t('product.recommendations')} />}>
          <Recommendations title={t('product.recommendations')} recommendations={getRecommendations(product.code)} />
        </Suspense>
      </main>
    </>
  );
}
