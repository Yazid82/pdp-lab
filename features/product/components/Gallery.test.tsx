// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Gallery from './Gallery';

// Galerie (FONC-7) : l'image principale est la seule image nommée ; les vignettes ont alt="".

const medias = [1, 2, 3].map((n) => ({ url: `https://img.test/${n}.jpg`, alt: `Vue ${n}` }));

afterEach(cleanup);

describe('Gallery', () => {
  it('un clic sur la vignette k affiche le média k en image principale', async () => {
    const user = userEvent.setup();
    render(<Gallery medias={medias} thumbLabel="Afficher la vue {n}" />);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('Vue 1');

    const thumbs = screen.getAllByTestId('gallery-thumb');
    expect(thumbs).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Afficher la vue 3' })).toBe(thumbs[2]);
    await user.click(thumbs[2]);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('Vue 3');
    expect(screen.getByRole('img').getAttribute('src')).toBe('https://img.test/3.jpg');
    await user.click(thumbs[1]);
    expect(screen.getByRole('img').getAttribute('alt')).toBe('Vue 2');
  });
});
