// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GlobalError from './global-error';

// Écran d'erreur racine (module 18, O2-3) : mêmes règles que app/fr/produit/error.tsx, dans son propre
// document. Rendu dans `document` (le composant fournit <html> et <body>).
const TEMOIN = 'TEMOIN-OBS-7f3a';
const DIGEST = '2984751263';

afterEach(cleanup);

function failure(): Error & { digest?: string } {
  const error: Error & { digest?: string } = new Error(TEMOIN);
  error.stack = `Error: ${TEMOIN}\n    at RootLayout (${TEMOIN}.tsx:1:1)`;
  error.digest = DIGEST;
  return error;
}

const renderDocument = (reset: () => void = () => undefined) =>
  render(<GlobalError error={failure()} reset={reset} />, { container: document });

describe('app/global-error.tsx', () => {
  it('O2-3 : son propre document en français (<html lang="fr">, <body>)', () => {
    renderDocument();
    expect(document.documentElement.getAttribute('lang')).toBe('fr');
    expect(document.body.querySelector('h1')).not.toBeNull();
  });

  it('O2-3 : titre générique, référence et alerte', () => {
    renderDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Une erreur est survenue' })).not.toBeNull();
    expect(screen.queryByText(`Référence : ${DIGEST}`)).not.toBeNull();
    expect(screen.queryByRole('alert')?.textContent ?? '').toContain('Une erreur est survenue');
  });

  it('O2-3 : « Réessayer » appelle reset', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    renderDocument(reset);
    const button = screen.queryByRole('button', { name: 'Réessayer' });
    expect(button).not.toBeNull();
    await user.click(button as HTMLElement);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('O2-3 : jamais error.message ni la pile', () => {
    renderDocument();
    expect(document.body.querySelector('h1')).not.toBeNull(); // l'écran est bien rendu (pas de vert par vide)
    expect(document.documentElement.outerHTML).not.toContain(TEMOIN);
  });
});
