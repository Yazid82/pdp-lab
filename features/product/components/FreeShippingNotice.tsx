import { freeShippingMessage, type FreeShipping, type FreeShippingLabels } from '@/features/product/domain/freeShipping';

type Props = { result: FreeShipping | null; labels: FreeShippingLabels };

/**
 * Message de livraison offerte [PO, 2026-12-15]. Sans 'use client' : il est rendu par l'îlot
 * AddToCart, qui détient la quantité. La zone reste présente quand il n'y a pas de message (quantité
 * invalide), pour que ses changements soient annoncés. role="status" (annonce polie implicite), sans
 * attribut aria-live : le filet erreurs-panier cible `main [aria-live]` [Décision, 2026-12-15].
 */
export default function FreeShippingNotice({ result, labels }: Props) {
  return (
    <p role="status" className="small">
      {result ? freeShippingMessage(result, labels) : ''}
    </p>
  );
}
