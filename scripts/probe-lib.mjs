// Sonde locale de /api/health (module 18, O3) : fonctions pures, testées par scripts/probe-lib.test.ts.
// La boucle (fetch, minuterie, sortie) est dans scripts/probe.mjs.

/** Valeurs par défaut (O3-5) : un essai toutes les 10 s, délai de 3 s, alerte au 3e échec consécutif. */
export const PROBE_DEFAULTS = { url: 'http://localhost:3000', intervalMs: 10_000, timeoutMs: 3_000, threshold: 3 };

const isObject = (value) => typeof value === 'object' && value !== null;

/**
 * Résultat brut d'un essai → succès ou échec, avec sa raison (O3-1). Succès : 200 **et** `status: "ok"`.
 * Un 503 garde le buildId du corps (la version qui répond reste utile pendant une panne).
 */
export function classify(raw) {
  if ('error' in raw) return { ok: false, reason: raw.error, buildId: null };
  const body = isObject(raw.body) ? raw.body : null;
  const buildId = body && typeof body.buildId === 'string' ? body.buildId : null;
  if (raw.status !== 200) return { ok: false, reason: 'http', buildId };
  if (body?.status !== 'ok') return { ok: false, reason: 'status', buildId };
  return { ok: true, reason: 'ok', buildId };
}

/** État de départ de la machine à états. */
export function initialState() {
  return { failures: 0, alerted: false, buildId: null };
}

/**
 * Un essai classé fait avancer l'état ; renvoie le nouvel état et les événements à écrire.
 * O3-2 : une seule alerte au `threshold`-ième échec consécutif ; `probe.recovered` au premier succès
 * qui suit une alerte ; un succès remet le compteur à 0.
 * O3-3 : `probe.build_changed` quand un succès porte un buildId différent du dernier succès connu.
 */
export function step(state, check, threshold) {
  const events = [];
  if (!check.ok) {
    const failures = state.failures + 1;
    const alert = !state.alerted && failures >= threshold;
    if (alert) events.push({ event: 'probe.alert', failures });
    return { state: { failures, alerted: state.alerted || alert, buildId: state.buildId }, events };
  }
  if (state.alerted) events.push({ event: 'probe.recovered' });
  if (state.buildId !== null && check.buildId !== null && check.buildId !== state.buildId) {
    events.push({ event: 'probe.build_changed', from: state.buildId, to: check.buildId });
  }
  return { state: { failures: 0, alerted: false, buildId: check.buildId ?? state.buildId }, events };
}

/** Nombre strictement positif (fini), sinon une erreur qui nomme l'argument. */
function positive(flag, value, { integer = false } = {}) {
  const n = Number(value);
  if (value === undefined || value.trim() === '' || !Number.isFinite(n) || n <= 0 || (integer && !Number.isInteger(n))) {
    throw new Error(`${flag} : nombre ${integer ? 'entier ' : ''}strictement positif attendu (reçu : ${value ?? 'rien'}).`);
  }
  return n;
}

/** Arguments de la ligne de commande (`--url`, `--interval` et `--timeout` en secondes, `--threshold`). */
export function parseArgs(argv) {
  const options = { ...PROBE_DEFAULTS };
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    switch (flag) {
      case '--url': {
        let url;
        try {
          url = new URL(value ?? '');
        } catch {
          url = null;
        }
        if (!url || (url.protocol !== 'http:' && url.protocol !== 'https:')) {
          throw new Error(`--url : URL http(s) attendue (reçu : ${value ?? 'rien'}).`);
        }
        options.url = value;
        break;
      }
      case '--interval':
        options.intervalMs = Math.round(positive(flag, value) * 1000);
        break;
      case '--timeout':
        options.timeoutMs = Math.round(positive(flag, value) * 1000);
        break;
      case '--threshold':
        options.threshold = positive(flag, value, { integer: true });
        break;
      default:
        throw new Error(`${flag} : argument inconnu (--url, --interval, --timeout, --threshold).`);
    }
  }
  return options;
}
