'use client';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * Îlot : ouvre et ferme le méga-menu. Les liens sont rendus côté serveur et passés en children :
 * aucun arbre de menu ne transite en props (spec §5). Échap ferme le menu et rend le focus au bouton
 * (motif « disclosure », docs/conventions.md : navigation complète au clavier).
 */
export default function MegaMenuToggle({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="menu-btn"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={closeOnEscape}
      >
        {label}
      </button>
      {/* Sous la barre du header (56 px), comme dans l'ancien header, sans toucher au CSS global. */}
      <div hidden={!open} onKeyDown={closeOnEscape} style={{ position: 'absolute', top: 56, left: 0, right: 0, zIndex: 10 }}>
        {children}
      </div>
    </>
  );
}
