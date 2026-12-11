'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { push } from '@/shared/tracking';

/**
 * Îlot sans props : page_view avec {path} après l'hydratation, puis à chaque changement de chemin
 * (TRACK-1, constat 7). Un rafraîchissement du même chemin (server action) n'en renvoie pas.
 */
export default function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    push('page_view', { path: pathname });
  }, [pathname]);
  return null;
}
