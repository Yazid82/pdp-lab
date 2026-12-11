'use client';
import { useState } from 'react';
import type { Media } from '@/features/product/domain/types';

/**
 * Îlot : galerie (FONC-7). Props minimales : les médias `{url, alt}` seulement (ARCH-5).
 * L'image principale est la seule nommée (« Vue n ») ; les vignettes ont alt="".
 * <img> et non next/image : les images sont externes et next.config n'autorise aucun domaine.
 */
export default function Gallery({ medias }: { medias: Media[] }) {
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
