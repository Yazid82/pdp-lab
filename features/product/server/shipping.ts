import 'server-only';
import type { Env } from '@/shared/config/env';
import type { T } from '@/shared/i18n/server';
import type { FreeShippingLabels } from '@/features/product/domain/freeShipping';

// SQUELETTE P1 (tests rouges) : signature définitive, valeur volontairement fausse (critère P1-6).

/** Libellés de la livraison offerte, ou `undefined` si l'interrupteur est coupé (aucun message). */
export function freeShippingLabels(t: T, env: Env): FreeShippingLabels | undefined {
  // volontairement inversé
  return env.freeShippingEnabled
    ? undefined
    : { free: t('product.shipping.free'), remaining: t('product.shipping.remaining') };
}
