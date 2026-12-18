// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductError from './error';

// Écran d'erreur de la PDP (module 18, O2-1, O2-2, O2-4) : message générique en français, référence
// (digest), bouton « Réessayer » qui appelle reset ; jamais error.message ni la pile (valeur témoin).
const TEMOIN = 'TEMOIN-OBS-7f3a';
const DIGEST = '2984751263';

afterEach(cleanup);

function failure(digest?: string): Error & { digest?: string } {
  const error: Error & { digest?: string } = new Error(TEMOIN);
  error.stack = `Error: ${TEMOIN}\n    at Description (${TEMOIN}.tsx:1:1)`;
  if (digest) error.digest = digest;
  return error;
}

describe('app/fr/produit/error.tsx', () => {
  it('O2-1 : titre générique en français (h1)', () => {
    render(<ProductError error={failure(DIGEST)} reset={() => undefined} />);
    expect(screen.queryByRole('heading', { level: 1, name: 'Une erreur est survenue' })).not.toBeNull();
  });

  it('O2-1 : la référence (digest) est affichée', () => {
    render(<ProductError error={failure(DIGEST)} reset={() => undefined} />);
    expect(screen.queryByText(`Référence : ${DIGEST}`)).not.toBeNull();
  });

  it('O2-1 : sans digest, pas de ligne « Référence »', () => {
    render(<ProductError error={failure()} reset={() => undefined} />);
    expect(screen.queryByRole('heading', { level: 1, name: 'Une erreur est survenue' })).not.toBeNull();
    expect(screen.queryByText(/Référence/)).toBeNull();
  });

  it('O2-1, O2-4 : « Réessayer » (nom accessible, clavier) appelle reset une fois', async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    render(<ProductError error={failure(DIGEST)} reset={reset} />);
    const button = screen.queryByRole('button', { name: 'Réessayer' });
    expect(button).not.toBeNull();
    expect(button?.getAttribute('type')).toBe('button');
    button?.focus();
    await user.keyboard('{Enter}');
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('O2-2 : jamais error.message ni la pile (texte et attributs)', () => {
    const { container } = render(<ProductError error={failure(DIGEST)} reset={() => undefined} />);
    expect(container.querySelector('h1')).not.toBeNull(); // l'écran est bien rendu (pas de vert par vide)
    expect(container.innerHTML).not.toContain(TEMOIN);
  });

  it('O2-4 : le message est annoncé (role="alert") et contient le titre', () => {
    render(<ProductError error={failure(DIGEST)} reset={() => undefined} />);
    expect(screen.queryByRole('alert')?.textContent ?? '').toContain('Une erreur est survenue');
  });
});
