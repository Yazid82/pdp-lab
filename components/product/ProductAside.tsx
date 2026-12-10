import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { api } from '@/lib/http';
import { push } from '@/lib/tracking';
import { useT } from '@/lib/i18n';

export default function ProductAside() {
  const t = useT();
  const dispatch = useDispatch();
  const product = useSelector((s: RootState) => s.products.current);
  const price = useSelector((s: RootState) => s.products.price);
  const user = useSelector((s: RootState) => s.root.user.current);
  const [qty, setQty] = useState(1);

  // connecté : le prix personnalisé est chargé côté client, après l'hydratation
  useEffect(() => {
    if (user && product) api(`/api/price?code=${product.code}`).then((p) => dispatch({ type: 'SET_PRICE', payload: p }));
  }, [user?.id, product?.code]);

  async function addToCart() {
    const r = await fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ qty }) });
    const { count } = await r.json();
    dispatch({ type: 'SET_CART_COUNT', payload: count });
    push('add_to_cart', { code: product.code, qty });
  }

  return (
    <aside className="aside">
      <div className="price" data-testid="price">
        {price ? <>{price.value.toFixed(2)} € <small>{t('product.priceHT')}</small>{price.personalized && <em> — {t('product.yourPrice')}</em>}</> : <span className="skeleton" />}
      </div>
      <p>{price && (price.stock > 0 ? `${t('product.stock')} (${price.stock})` : t('product.outOfStock'))}</p>
      <div className="buy">
        <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Quantité" />
        <button onClick={addToCart} disabled={!price}>{t('product.addToCart')}</button>
      </div>
    </aside>
  );
}
