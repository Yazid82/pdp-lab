'use client';
import { useId, useState, type FormEvent } from 'react';
import { useDispatch } from 'react-redux';
import { push } from '@/shared/tracking';
import { freeShipping, type FreeShippingLabels } from '@/features/product/domain/freeShipping';
import FreeShippingNotice from './FreeShippingNotice';

/** Réponse de la server action (spec §4), décrite ici car components/ n'importe pas server/ (ARCH-1). */
export type AddToCartResult =
  | { ok: true; count: number }
  | { ok: false; error: 'VALIDATION'; fieldErrors: Record<string, string> }
  | { ok: false; error: 'NOT_FOUND' };

export type AddToCartAction = (input: { code: string; qty: number }) => Promise<AddToCartResult>;

export type AddToCartLabels = {
  quantity: string;
  submit: string;
  notFound: string;
  network: string;
};

type Props = {
  code: string;
  /** Server action addToCart, passée par la page. */
  action: AddToCartAction;
  labels: AddToCartLabels;
  /** Vrai tant que le prix est absent (spec §6). */
  disabled: boolean;
  /**
   * Livraison offerte [PO, 2026-12-15] : prix unitaire HT en centimes, null (ou absent) sans prix ou
   * pour un produit non vendable, et alors aucun message.
   */
  unitPriceCents?: number | null;
  shippingLabels?: FreeShippingLabels;
};

/**
 * Îlot : message de livraison offerte (suit la quantité saisie), quantité + bouton (FONC-6). Props minimales (ARCH-5). Erreur de champ reliée au champ par
 * aria-describedby, erreur globale dans une zone aria-live (ACT-5). Après un ajout réussi :
 * SET_CART_COUNT puis add_to_cart (TRACK-3) ; rien en cas d'échec.
 */
export default function AddToCart({ code, action, labels, disabled, unitPriceCents = null, shippingLabels }: Props) {
  const dispatch = useDispatch();
  const id = useId();
  const [qty, setQty] = useState('1');
  const [pending, setPending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const qtyId = `${id}-qty`;
  const qtyErrorId = `${id}-qty-error`;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFieldError(null);
    setGlobalError(null);
    const quantity = Number(qty);
    try {
      const result = await action({ code, qty: quantity });
      if (result.ok) {
        dispatch({ type: 'SET_CART_COUNT', payload: result.count });
        push('add_to_cart', { code, qty: quantity });
      } else if (result.error === 'VALIDATION') {
        if (result.fieldErrors.qty) setFieldError(result.fieldErrors.qty);
        else setGlobalError(labels.notFound);
      } else {
        setGlobalError(labels.notFound);
      }
    } catch {
      setGlobalError(labels.network);
    } finally {
      setPending(false);
    }
  }

  return (
    // noValidate : la validation est celle du serveur (zod), et ses erreurs sont affichées (ACT-5).
    <form className="buy-form" onSubmit={onSubmit} noValidate>
      {unitPriceCents !== null && shippingLabels && (
        <FreeShippingNotice result={freeShipping(unitPriceCents, Number(qty))} labels={shippingLabels} />
      )}
      <div className="buy">
        <label htmlFor={qtyId}>{labels.quantity}</label>
        <input
          id={qtyId}
          type="number"
          min={1}
          max={999}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? qtyErrorId : undefined}
        />
        <button type="submit" disabled={disabled || pending}>
          {labels.submit}
        </button>
      </div>
      {fieldError && (
        <p id={qtyErrorId} className="small">
          {fieldError}
        </p>
      )}
      <p aria-live="polite" className="small">
        {globalError}
      </p>
    </form>
  );
}
