import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { push } from '@/lib/tracking';
import Breadcrumb from './Breadcrumb';
import Gallery from './Gallery';
import ProductAside from './ProductAside';
import Description from './Description';
import Attributes from './Attributes';
import Recommendations from './Recommendations';

export default function ProductView() {
  const product = useSelector((s: RootState) => s.products.current);
  const price = useSelector((s: RootState) => s.products.price);

  // product_loaded n'est envoyé qu'une fois le prix connu
  useEffect(() => {
    if (product && price) push('product_loaded', { code: product.code, price: price.value });
  }, [product?.code, price?.value]);

  if (!product) return null;
  return (
    <main className="container">
      <Breadcrumb />
      <div className="pdp">
        <Gallery />
        <div>
          <h1>{product.name}</h1>
          <p className="ref">{product.brand} · Réf. {product.code}</p>
          <ProductAside />
        </div>
      </div>
      <Description />
      <Attributes />
      <Recommendations />
    </main>
  );
}
