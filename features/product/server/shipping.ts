import 'server-only';
import type { Env } from '@/shared/config/env';
import type { T } from '@/shared/i18n/server';
import type { FreeShippingLabels } from '@/features/product/domain/freeShipping';

/**
 * Interrupteur de la livraison offerte (module 17, P1-6) : coupé, la page ne passe aucun libellé à
 * PriceBlock, donc aucun message ; ni le flag ni les libellés n'arrivent au navigateur.
 */
export function freeShippingLabels(t: T, env: Env): FreeShippingLabels | undefined {
  if (!env.freeShippingEnabled) return undefined;
  return { free: t('product.shipping.free'), remaining: t('product.shipping.remaining') };
}
