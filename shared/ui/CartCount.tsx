'use client';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';

/** Cookie `cartCount` du navigateur : entier ≥ 0, sinon 0 (il est modifiable par le client, R5). */
function readCartCookie(): number {
  const match = document.cookie.match(/(?:^|; )cartCount=([^;]*)/);
  const value = match ? Number(decodeURIComponent(match[1])) : 0;
  return Number.isInteger(value) && value >= 0 ? value : 0;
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
