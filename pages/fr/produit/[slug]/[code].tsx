// La PDP, en Pages Router, avec les mêmes habitudes que chez Rubix.
import Head from 'next/head';
import type { NextPageContext } from 'next';
import type { Store } from 'redux';
import { api, readCookie } from '@/lib/http';
import ProductView from '@/components/product/ProductView';
import NotFound from '@/components/NotFound';

type Props = { notFound?: boolean };

export default function ProductPage({ notFound }: Props) {
  if (notFound) return <NotFound />;
  return (
    <>
      <Head><title>Fiche produit — PDP Lab</title></Head>
      <ProductView />
    </>
  );
}

ProductPage.getInitialProps = async (ctx: NextPageContext & { store: Store }): Promise<Props> => {
  const { slug, code } = ctx.query as { slug: string; code: string };
  const { store, req, res } = ctx;

  const [product, medias] = await Promise.all([
    api<any>(`/api/product?code=${code}`, req),
    api<any[]>(`/api/medias?code=${code}`, req),
  ]);

  if (!product) {
    if (res) res.statusCode = 404;
    return { notFound: true };
  }
  if (slug !== product.slug && res) {
    res.writeHead(302, { Location: `/fr/produit/${product.slug}/${product.code}` });
    res.end();
    return {};
  }

  store.dispatch({ type: 'SET_PRODUCT', payload: product });
  store.dispatch({ type: 'SET_MEDIAS', payload: medias });

  const isAnonymous = !readCookie('customerId', req);
  if (isAnonymous) {
    // anonyme : prix public rendu côté serveur, page mise en cache par le CDN
    store.dispatch({ type: 'SET_PRICE', payload: await api(`/api/price?code=${code}`, req) });
    res?.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=3600');
  }
  return {};
};
