export type StockLabels = { inStock: string; outOfStock: string };

/** « En stock (n) » si n > 0, sinon « Rupture ». */
export function stockLabel(stock: number, labels: StockLabels): string {
  return stock > 0 ? `${labels.inStock} (${stock})` : labels.outOfStock;
}
