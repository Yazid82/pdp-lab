import { displayPrice, type PriceLabels } from '@/features/product/domain/price';
import type { StockLabels } from '@/features/product/domain/stock';
import type { PriceView } from '@/features/product/domain/types';
import StockLabel from './StockLabel';

export type PriceBlockLabels = PriceLabels & StockLabels;

type Props = {
  /** Prix lu par la page (promesse non attendue, pour être streamé dans le Suspense). */
  price: Promise<PriceView | null>;
  labels: PriceBlockLabels;
};

/** Bloc prix + stock. Server Component asynchrone, rendu dans le Suspense de la page. */
export default async function PriceBlock({ price: pricePromise, labels }: Props) {
  const price = await pricePromise;
  return (
    <aside className="aside">
      <div className="price" data-testid="price">
        {price && displayPrice(price, labels)}
      </div>
      {price && <StockLabel stock={price.stock} labels={labels} />}
    </aside>
  );
}
