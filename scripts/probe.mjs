// Sonde locale de /api/health (module 18, O3). Lancée par toi, serveur démarré :
//   npm run probe -- --url http://localhost:3000 [--interval 10] [--timeout 3] [--threshold 3]
// stdout : une ligne JSON par essai (probe.start, puis probe.check).
// stderr : probe.alert (avec un bip), probe.recovered, probe.build_changed. Arrêt : Ctrl+C.
import { classify, initialState, parseArgs, step } from './probe-lib.mjs';

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(2);
}

const endpoint = new URL('/api/health', options.url).toString();
const write = (stream, line) => stream.write(`${JSON.stringify({ ts: new Date().toISOString(), ...line })}\n`);

/** Vérifications du corps (`{ backend: 'ok' | 'ko', … }`), recopiées seulement si elles ont cette forme. */
function checksOf(body) {
  if (typeof body !== 'object' || body === null || typeof body.checks !== 'object' || body.checks === null) return undefined;
  const entries = Object.entries(body.checks);
  return entries.every(([, v]) => v === 'ok' || v === 'ko') ? Object.fromEntries(entries) : undefined;
}

/** Un essai : statut, corps JSON (null s'il est illisible), ou erreur (délai, réseau). */
async function attempt() {
  const startedAt = performance.now();
  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(options.timeoutMs), cache: 'no-store' });
    let body = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { raw: { status: res.status, body }, status: res.status, checks: checksOf(body), durationMs: Math.round(performance.now() - startedAt) };
  } catch (error) {
    const timeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return { raw: { error: timeout ? 'timeout' : 'network' }, status: null, checks: undefined, durationMs: Math.round(performance.now() - startedAt) };
  }
}

let state = initialState();

async function tick() {
  const { raw, status, checks, durationMs } = await attempt();
  const check = classify(raw);
  write(process.stdout, { event: 'probe.check', ok: check.ok, reason: check.reason, status, durationMs, buildId: check.buildId, checks });
  const next = step(state, check, options.threshold);
  state = next.state;
  for (const event of next.events) {
    if (event.event === 'probe.alert') process.stderr.write('\u0007');
    write(process.stderr, event);
  }
  setTimeout(tick, options.intervalMs); // un essai à la fois : le suivant part après la fin du précédent
}

write(process.stdout, { event: 'probe.start', endpoint, intervalMs: options.intervalMs, timeoutMs: options.timeoutMs, threshold: options.threshold });
tick();
