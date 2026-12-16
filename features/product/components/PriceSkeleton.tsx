import type { AddToCartLabels } from './AddToCart';

type Props = { labels: Pick<AddToCartLabels, 'quantity' | 'submit'> };

/**
 * Fallback du Suspense du prix : même hauteur que le prix prêt (pas de CLS). Pas de
 * data-testid="price" ici : pendant le streaming, le squelette et le prix coexistent un instant,
 * et le sélecteur du prix doit rester unique (FONC-4, CACHE-5).
 *
 * Spec §6 « Prix en attente » : le formulaire d'ajout est affiché, champ et bouton désactivés, sans
 * JavaScript (Server Component, pas d'îlot dans un fallback). Il a la même structure que AddToCart
 * et il est remplacé par l'îlot quand le prix arrive.
 */
export default function PriceSkeleton({ labels }: Props) {
  return (
    <aside className="aside" aria-busy="true">
      <div className="price">
        <span className="skeleton" />
      </div>
      <form className="buy-form">
        {/* Place du message de livraison offerte (même hauteur, pas de CLS), sans texte ni role. */}
        <p className="small" />
        <div className="buy">
          {/* Un seul squelette de prix par page : l'id fixe est unique. */}
          <label htmlFor="price-skeleton-qty">{labels.quantity}</label>
          <input id="price-skeleton-qty" type="number" defaultValue={1} disabled />
          <button type="submit" disabled>
            {labels.submit}
          </button>
        </div>
        <p className="small" />
      </form>
    </aside>
  );
}
