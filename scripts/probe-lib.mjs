// Sonde locale de /api/health (module 18, O3) : fonctions pures, testées par scripts/probe-lib.test.ts.
// La boucle (fetch, minuterie, sortie) est dans scripts/probe.mjs.

/** Valeurs par défaut (O3-5) : un essai toutes les 10 s, délai de 3 s, alerte au 3e échec consécutif. */
export const PROBE_DEFAULTS = { url: 'http://localhost:3000', intervalMs: 10_000, timeoutMs: 3_000, threshold: 3 };

/** Résultat brut d'un essai → succès ou échec, avec sa raison (O3-1). */
export function classify(raw) {
  // SQUELETTE (O3, test rouge) : valeur fausse.
  void raw;
  return { ok: false, reason: 'ok', buildId: null };
}

/** État de départ de la machine à états. */
export function initialState() {
  // SQUELETTE (O3, test rouge) : valeur fausse.
  return { failures: -1, alerted: true, buildId: 'faux' };
}

/** Un essai classé fait avancer l'état ; renvoie le nouvel état et les événements à écrire (O3-2, O3-3). */
export function step(state, check, threshold) {
  // SQUELETTE (O3, test rouge) : rien ne bouge.
  void check;
  void threshold;
  return { state, events: [] };
}

/** Arguments de la ligne de commande (`--url`, `--interval` et `--timeout` en secondes, `--threshold`). */
export function parseArgs(argv) {
  // SQUELETTE (O3, test rouge) : valeur fausse, ne lève jamais.
  void argv;
  return { url: '', intervalMs: 0, timeoutMs: 0, threshold: 0 };
}
