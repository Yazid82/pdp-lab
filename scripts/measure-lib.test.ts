// PERF-3 : les signatures de slice de measure-lib suivent le store réel (lib/store.ts). Une slice ajoutée
// sans signature, ou une clé renommée dans sa slice, rendrait le garde-fou aveugle : ce test échoue alors.
import { describe, expect, it } from 'vitest';
import { makeStore, type RootState } from '@/lib/store';
import { STORE_SLICE_SIGNATURES, storeSlicesOf } from './measure-lib.mjs';

// Toutes les signatures figurent dans l'état initial. Si l'une visait une clé absente de l'état initial,
// on préchargerait ici une fixture de la slice concernée (makeStore(fixture)).
const state: RootState = makeStore().getState();
const slices = Object.keys(state);
const signed = Object.keys(STORE_SLICE_SIGNATURES);

describe('signatures des slices du store (PERF-3)', () => {
  it('chaque slice de lib/store.ts a une signature', () => {
    expect(slices.filter((s) => !signed.includes(s))).toEqual([]);
  });

  it('chaque signature désigne une slice existante', () => {
    expect(signed.filter((s) => !slices.includes(s))).toEqual([]);
  });

  it.each(Object.entries(STORE_SLICE_SIGNATURES))('la signature de %s figure dans sa slice', (name, sig) => {
    const slice: unknown = (state as Record<string, unknown>)[name];
    expect(JSON.stringify(slice) ?? '').toContain(sig);
  });

  it('trouve chaque slice dans un store sérialisé et échappé comme dans le payload RSC', () => {
    const escaped = JSON.stringify(JSON.stringify(state));
    expect(storeSlicesOf(escaped).sort()).toEqual([...slices].sort());
  });

  it('ne trouve rien dans un payload sans store', () => {
    expect(storeSlicesOf('["$","div",null,{"medias":[],"data-testid":"recommendations"}]')).toEqual([]);
  });
});
