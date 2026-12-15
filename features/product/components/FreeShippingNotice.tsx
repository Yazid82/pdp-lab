import type { FreeShipping, FreeShippingLabels } from '@/features/product/domain/freeShipping';

type Props = { result: FreeShipping | null; labels: FreeShippingLabels };

// COQUILLE (phase 2, tests d'acceptation rouges) : rendu volontairement faux. Implémentation en phase 3.
export default function FreeShippingNotice(_props: Props) {
  return <p role="status">non implémenté</p>;
}
