import type { PriceView } from './types';

export type PriceLabels = { ht: string; yourPrice: string };

/** Montant affiché : deux décimales et le symbole euro (`313.99 €`). */
export function formatAmount(value: number): string {
  return `${value.toFixed(2)} €`;
}

/** Prix affiché : `313.99 € HT`, suivi de « — Votre prix client » s'il est personnalisé. */
export function displayPrice(price: Pick<PriceView, 'value' | 'personalized'>, labels: PriceLabels): string {
  const base = `${formatAmount(price.value)} ${labels.ht}`;
  return price.personalized ? `${base} — ${labels.yourPrice}` : base;
}
