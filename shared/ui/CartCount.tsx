'use client';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
import { cartCountFromCookies, readCookieValue } from '@/shared/cart/cookie';

/** Cookie du compteur (`cart_count`, sinon `cartCount`, module 17 E1) : entier ≥ 0, sinon 0 (R5). */
function readCartCookie(): number {
  return cartCountFromCookies((name) => readCookieValue(document.cookie, name));
}

/**
 * Îlot : compteur panier (D2). Côté serveur et à l'hydratation, il affiche le libellé seul, sans
 * nombre (FONC-13, CACHE-4) ; au montage, il lit le cookie et dispatch SET_CART_COUNT.
 */
export default function CartCount({ label }: { label: string }) {
  const dispatch = useDispatch();
  const count = useSelector((s: RootState) => s.root.cart.count);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    dispatch({ type: 'SET_CART_COUNT', payload: readCartCookie() });
    setMounted(true);
  }, [dispatch]);

  return (
    <span className="cart" data-testid="cart-count">
      {mounted ? `${label} (${count})` : label}
    </span>
  );
}
