'use client';
import { useState, type ReactNode } from 'react';

/**
 * Îlot : ouvre et ferme le méga-menu. Les liens sont rendus côté serveur et passés en children :
 * aucun arbre de menu ne transite en props (spec §5).
 */
export default function MegaMenuToggle({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="menu-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
      </button>
      {/* Sous la barre du header (56 px), comme dans l'ancien header, sans toucher au CSS global. */}
      <div hidden={!open} style={{ position: 'absolute', top: 56, left: 0, right: 0, zIndex: 10 }}>
        {children}
      </div>
    </>
  );
}
