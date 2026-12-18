// Types de scripts/probe-lib.mjs, pour les tests TypeScript (allowJs est désactivé).
export type ProbeOptions = { url: string; intervalMs: number; timeoutMs: number; threshold: number };
export const PROBE_DEFAULTS: ProbeOptions;

/** Essai brut : statut HTTP et corps JSON lu, ou erreur (délai dépassé, réseau). */
export type RawResult =
  | { status: number; body: unknown }
  | { error: 'timeout' | 'network' };
export type FailureReason = 'http' | 'timeout' | 'network' | 'status';
export type Check =
  | { ok: true; reason: 'ok'; buildId: string | null }
  | { ok: false; reason: FailureReason; buildId: string | null };
export function classify(raw: RawResult): Check;

export type ProbeState = { failures: number; alerted: boolean; buildId: string | null };
export type ProbeEvent =
  | { event: 'probe.alert'; failures: number }
  | { event: 'probe.recovered' }
  | { event: 'probe.build_changed'; from: string; to: string };
export function initialState(): ProbeState;
export function step(state: ProbeState, check: Check, threshold: number): { state: ProbeState; events: ProbeEvent[] };

export function parseArgs(argv: string[]): ProbeOptions;
