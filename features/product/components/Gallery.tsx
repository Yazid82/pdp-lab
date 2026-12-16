'use client';
import { useState } from 'react';
import type { Media } from '@/features/product/domain/types';

/**
 * Îlot : galerie (FONC-7). Props minimales : les médias `{url, alt}` et le libellé des vignettes (ARCH-5).
 * L'image principale est la seule image nommée (« Vue n ») ; les vignettes ont alt="" et leur bouton est
 * nommé par aria-label (`thumbLabel`, « Afficher la vue {n} », axe button-name).
 * <img> et non next/image : images statiques locales de public/img/produits, déjà au bon format (lot V0).
 */
export default function Gallery({ medias, thumbLabel }: { medias: Media[]; thumbLabel: string }) {
  const [current, setCurrent] = useState(0);
  if (!medias.length) return <div />;
  const main = medias[current];
  return (
    <div className="gallery">
      <img src={main.url} alt={main.alt} width={600} height={600} />
      <div className="thumbs">
        {medias.map((m, k) => (
          <button
            key={m.url}
            type="button"
            data-testid="gallery-thumb"
            aria-label={thumbLabel.replace('{n}', String(k + 1))}
            onClick={() => setCurrent(k)}
            className={k === current ? 'active' : ''}
          >
            <img src={m.url} alt="" width={80} height={80} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
