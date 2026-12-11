// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MegaMenuToggle from './MegaMenuToggle';

// Bouton du méga-menu (FONC-8) : aria-expanded suit l'état, le menu est masqué (hidden) quand il est fermé.

afterEach(cleanup);

describe('MegaMenuToggle', () => {
  it('ouvre puis ferme le menu, aria-expanded suit l’état', async () => {
    const user = userEvent.setup();
    render(
      <MegaMenuToggle label="Produits ▾">
        <nav>
          <a href="/fr/c/1">Pompes</a>
        </nav>
      </MegaMenuToggle>,
    );
    const button = screen.getByRole('button', { name: 'Produits ▾' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Pompes' })).toBeNull();

    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Pompes' })).toBeTruthy();

    await user.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('link', { name: 'Pompes' })).toBeNull();
  });

  it('Échap ferme le menu ouvert et rend le focus au bouton', async () => {
    const user = userEvent.setup();
    render(
      <MegaMenuToggle label="Produits ▾">
        <nav>
          <a href="/fr/c/1">Pompes</a>
        </nav>
      </MegaMenuToggle>,
    );
    const button = screen.getByRole('button', { name: 'Produits ▾' });
    await user.click(button);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Pompes' }));
    await user.keyboard('{Escape}');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });
});
