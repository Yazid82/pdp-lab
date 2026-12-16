import { displayPrice, type PriceLabels } from '@/features/product/domain/price';
import type { StockLabels } from '@/features/product/domain/stock';
import type { PriceView } from '@/features/product/domain/types';
import { toCents, type FreeShippingLabels } from '@/features/product/domain/freeShipping';
import StockLabel from './StockLabel';
import AddToCart, { type AddToCartAction, type AddToCartLabels } from './AddToCart';
import ProductLoadedTracker from './ProductLoadedTracker';

export type PriceBlockLabels = PriceLabels & StockLabels;

type Props = {
  code: string;
  /** Prix lu par la page (promesse non attendue, pour être streamé dans le Suspense). */
  price: Promise<PriceView | null>;
  labels: PriceBlockLabels;
  /** Server action et libellés de l'îlot AddToCart. */
  addToCart: AddToCartAction;
  cartLabels: AddToCartLabels;
  /** Livraison offerte : règle « vendable » (D9, isSellable) et libellés. Sans eux, aucun message. */
  sellable?: boolean;
  shippingLabels?: FreeShippingLabels;
};

/**
 * Bloc prix + stock + ajout au panier. Server Component asynchrone, rendu dans le Suspense de la
 * page. Le bouton reste désactivé si le prix est indisponible (spec §6).
 */
export default async function PriceBlock({
  code,
  price: pricePromise,
  labels,
  addToCart,
  cartLabels,
  sellable = false,
  shippingLabels,
}: Props) {
  const price = await pricePromise;
  // Livraison offerte : seulement avec un prix et un produit vendable [PO, 2026-12-15].
  const unitPriceCents = price && sellable ? toCents(price.value) : null;
  return (
    <aside className="aside">
      <div className="price" data-testid="price">
        {price && displayPrice(price, labels)}
      </div>
      {price && <StockLabel stock={price.stock} labels={labels} />}
      {price && <ProductLoadedTracker code={code} price={price.value} />}
      <AddToCart
        code={code}
        action={addToCart}
        labels={cartLabels}
        disabled={!price}
        unitPriceCents={unitPriceCents}
        shippingLabels={shippingLabels}
      />
    </aside>
  );
}
