'use client';
import { useEffect, useRef } from 'react';
import { push } from '@/shared/tracking';

/**
 * Îlot rendu dans le Suspense du prix, seulement quand le prix est connu : product_loaded
 * {code, price} une seule fois par affichage (TRACK-2), même si le bloc est re-rendu.
 */
export default function ProductLoadedTracker({ code, price }: { code: string; price: number }) {
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (sent.current === code) return;
    sent.current = code;
    push('product_loaded', { code, price });
  }, [code, price]);
  return null;
}
