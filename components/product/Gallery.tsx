import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/lib/store';
export default function Gallery() {
  const medias = useSelector((s: RootState) => s.products.medias);
  const [i, setI] = useState(0);
  if (!medias.length) return null;
  return (
    <div className="gallery">
      <img src={medias[i].url} alt={medias[i].alt} width={600} height={600} />
      <div className="thumbs">
        {medias.map((m: any, k: number) => (
          <button key={k} data-testid="gallery-thumb" onClick={() => setI(k)} className={k === i ? 'active' : ''}>
            <img src={m.url} alt="" width={80} height={80} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
