import 'server-only';
import { cache } from 'react';
import { backend } from '@/lib/backend';

export type T = (key: string) => string;

/**
 * Traducteur (ARCH-7, constat 8). Une clé manquante lève une erreur en dev et en test, pour être
 * vue tout de suite ; en production, la clé est affichée telle quelle, sans casser la page.
 */
export function makeT(dict: Record<string, string>, env: string | undefined = process.env.NODE_ENV): T {
  return (key) => {
    const value = dict[key];
    if (value !== undefined) return value;
    if (env !== 'production') throw new Error(`Traduction manquante : ${key}`);
    return key;
  };
}

/** Traductions lues côté serveur, une fois par requête. Un îlot client reçoit ses textes en props. */
export const getT = cache(async (): Promise<T> => makeT(await backend.translations()));
