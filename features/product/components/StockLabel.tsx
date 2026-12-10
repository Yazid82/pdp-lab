import { stockLabel, type StockLabels } from '@/features/product/domain/stock';

/** « En stock (n) » ou « Rupture » (FONC-5). Server Component. */
export default function StockLabel({ stock, labels }: { stock: number; labels: StockLabels }) {
  return <p>{stockLabel(stock, labels)}</p>;
}
