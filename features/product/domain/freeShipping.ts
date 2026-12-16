// Livraison offerte [PO, 2026-12-15] : montant HT = prix unitaire HT × quantité, calculé en centimes
// (entiers) pour éviter les erreurs d'arrondi des flottants. Règle pure, sans React ni Next (ARCH-2).

/** Seuil de la livraison offerte : 100,00 € HT [PO, 2026-12-15]. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 10_000;

/** Bornes de la quantité, les mêmes que la validation serveur (cartSchema.ts). */
const MIN_QTY = 1;
const MAX_QTY = 999;

export type FreeShipping = { kind: 'free' } | { kind: 'remaining'; cents: number };

/** `remaining` contient `{amount}`, remplacé par le montant restant au format fr-FR. */
export type FreeShippingLabels = { free: string; remaining: string };

/** Prix backend en euros (2 décimales) → centimes entiers. Seule conversion depuis un flottant. */
export function toCents(value: number): number {
  return Math.round(value * 100);
}

/** Offerte à partir du seuil, sinon montant restant ; null pour une quantité invalide (aucun message). */
export function freeShipping(unitCents: number, qty: number): FreeShipping | null {
  if (!Number.isInteger(qty) || qty < MIN_QTY || qty > MAX_QTY) return null;
  const total = unitCents * qty;
  return total >= FREE_SHIPPING_THRESHOLD_CENTS
    ? { kind: 'free' }
    : { kind: 'remaining', cents: FREE_SHIPPING_THRESHOLD_CENTS - total };
}

const EURO_FR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

/** Montant au format fr-FR : `12,50 €` (espace insécable fine avant le symbole). */
export function formatEuroFr(cents: number): string {
  return EURO_FR.format(cents / 100);
}

export function freeShippingMessage(result: FreeShipping, labels: FreeShippingLabels): string {
  return result.kind === 'free' ? labels.free : labels.remaining.replace('{amount}', formatEuroFr(result.cents));
}
