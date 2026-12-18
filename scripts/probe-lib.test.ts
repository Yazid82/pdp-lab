import { describe, expect, it } from 'vitest';
import { classify, initialState, parseArgs, PROBE_DEFAULTS, step, type Check, type ProbeState } from './probe-lib.mjs';

// Sonde locale de /api/health (module 18, O3) : classement d'un essai, machine à états (seuil d'échecs
// consécutifs, une seule alerte, retour), changement de buildId, arguments.

const OK = (buildId = 'B1'): Check => ({ ok: true, reason: 'ok', buildId });
const KO: Check = { ok: false, reason: 'http', buildId: 'B1' };

/** Joue une suite d'essais ; renvoie les noms d'événements de chaque essai et l'état final. */
function play(checks: Check[], threshold = 3): { events: string[][]; state: ProbeState } {
  let state = initialState();
  const events: string[][] = [];
  for (const check of checks) {
    const next = step(state, check, threshold);
    events.push(next.events.map((e) => e.event));
    state = next.state;
  }
  return { events, state };
}

describe('classify (O3-1)', () => {
  it('200 et status "ok" → succès, avec le buildId', () => {
    expect(classify({ status: 200, body: { status: 'ok', buildId: 'B1' } })).toEqual({ ok: true, reason: 'ok', buildId: 'B1' });
  });

  it('503 → échec http (le buildId du corps est gardé)', () => {
    expect(classify({ status: 503, body: { status: 'ko', buildId: 'B1', checks: { backend: 'ko' } } })).toEqual({
      ok: false,
      reason: 'http',
      buildId: 'B1',
    });
  });

  it('200 mais status différent de "ok", ou corps illisible → échec status', () => {
    expect(classify({ status: 200, body: { status: 'ko', buildId: 'B1' } })).toMatchObject({ ok: false, reason: 'status' });
    expect(classify({ status: 200, body: 'pas du JSON' })).toMatchObject({ ok: false, reason: 'status', buildId: null });
    expect(classify({ status: 200, body: null })).toMatchObject({ ok: false, reason: 'status', buildId: null });
  });

  it('délai dépassé ou erreur réseau → échec, sans buildId', () => {
    expect(classify({ error: 'timeout' })).toEqual({ ok: false, reason: 'timeout', buildId: null });
    expect(classify({ error: 'network' })).toEqual({ ok: false, reason: 'network', buildId: null });
  });
});

describe('machine à états (O3-2)', () => {
  it('état initial : aucun échec, pas d’alerte, buildId inconnu', () => {
    expect(initialState()).toEqual({ failures: 0, alerted: false, buildId: null });
  });

  it('2 échecs → aucune alerte, 2 échecs comptés', () => {
    const { events, state } = play([KO, KO]);
    expect(events).toEqual([[], []]);
    expect(state).toMatchObject({ failures: 2, alerted: false });
  });

  it('3e échec consécutif → une seule alerte, 4e → pas de nouvelle', () => {
    expect(play([KO, KO, KO, KO]).events).toEqual([[], [], ['probe.alert'], []]);
  });

  it('l’alerte porte le nombre d’échecs consécutifs', () => {
    let state = initialState();
    let last: ReturnType<typeof step>['events'] = [];
    for (let i = 0; i < 3; i++) ({ state, events: last } = step(state, KO, 3));
    expect(last).toEqual([{ event: 'probe.alert', failures: 3 }]);
  });

  it('un succès après l’alerte → rétabli, compteur à 0', () => {
    const { events, state } = play([OK(), KO, KO, KO, OK()]);
    expect(events).toEqual([[], [], [], ['probe.alert'], ['probe.recovered']]);
    expect(state).toMatchObject({ failures: 0, alerted: false });
  });

  it('un succès avant le seuil remet le compteur à 0, sans « rétabli »', () => {
    expect(play([KO, KO, OK(), KO, KO, KO]).events).toEqual([[], [], [], [], [], ['probe.alert']]);
  });

  it('le seuil est un paramètre (O3-5)', () => {
    expect(play([KO, KO], 1).events).toEqual([['probe.alert'], []]);
  });
});

describe('changement de buildId (O3-3)', () => {
  it('B1 puis B2 entre deux succès → build_changed (pas au premier succès)', () => {
    const { events, state } = play([OK('B1'), OK('B1'), OK('B2')]);
    expect(events).toEqual([[], [], ['probe.build_changed']]);
    expect(state.buildId).toBe('B2');
  });

  it('l’événement porte l’ancien et le nouveau buildId', () => {
    const first = step(initialState(), OK('B1'), 3);
    expect(step(first.state, OK('B2'), 3).events).toEqual([{ event: 'probe.build_changed', from: 'B1', to: 'B2' }]);
  });

  it('retour arrière (I3) : alerte, puis succès sur un nouveau build → rétabli et build_changed', () => {
    const { events } = play([OK('B1'), KO, KO, KO, OK('B0')]);
    expect(events[4].sort()).toEqual(['probe.build_changed', 'probe.recovered']);
  });

  it('un échec ne change pas le buildId retenu', () => {
    const { state } = play([OK('B1'), { ok: false, reason: 'http', buildId: 'B9' }]);
    expect(state.buildId).toBe('B1');
  });
});

describe('parseArgs (O3-5)', () => {
  it('sans argument → valeurs par défaut (10 s, 3 s, seuil 3, port 3000)', () => {
    expect(PROBE_DEFAULTS).toEqual({ url: 'http://localhost:3000', intervalMs: 10_000, timeoutMs: 3_000, threshold: 3 });
    expect(parseArgs([])).toEqual(PROBE_DEFAULTS);
  });

  it('--url, --interval et --timeout (secondes), --threshold', () => {
    expect(parseArgs(['--url', 'http://localhost:3100', '--interval', '5', '--timeout', '2', '--threshold', '2'])).toEqual({
      url: 'http://localhost:3100',
      intervalMs: 5_000,
      timeoutMs: 2_000,
      threshold: 2,
    });
  });

  it.each([
    [['--threshold', '0'], /--threshold/],
    [['--interval', 'abc'], /--interval/],
    [['--timeout', '-1'], /--timeout/],
    [['--url', 'ftp://x'], /--url/],
    [['--inconnu', '1'], /--inconnu/],
  ])('valeur invalide %j → erreur qui nomme l’argument', (argv, name) => {
    expect(() => parseArgs(argv)).toThrow(name);
  });
});
