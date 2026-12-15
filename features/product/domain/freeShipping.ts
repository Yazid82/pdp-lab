// COQUILLE (phase 2, tests d'acceptation rouges) : les fonctions existent pour que les tests échouent
// sur une assertion, pas sur un import. Chaque résultat est volontairement faux. Implémentation en phase 3.

/** Seuil de la livraison offerte : 100,00 € HT [PO, 2026-12-15]. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 10_000;

export type FreeShipping = { kind: 'free' } | { kind: 'remaining'; cents: number };

/** `remaining` contient `{amount}`, remplacé par le montant restant au format fr-FR. */
export type FreeShippingLabels = { free: string; remaining: string };

export function toCents(_value: number): number {
  return -1;
}

export function freeShipping(_unitCents: number, _qty: number): FreeShipping | null {
  return { kind: 'remaining', cents: -1 };
}

export function formatEuroFr(_cents: number): string {
  return '';
}

export function freeShippingMessage(_result: FreeShipping, _labels: FreeShippingLabels): string {
  return '';
}
