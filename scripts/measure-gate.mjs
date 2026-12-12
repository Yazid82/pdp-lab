// Garde-fou de npm run check (lot 4 des tests, option (a)) : après le build, démarre un serveur de
// production sur le port 3100, mesure la PDP en anonyme, C1 et C2, puis l'arrête. Code de sortie non
// nul si le payload RSC atteint 128 kB, si une fuite est trouvée dans le HTML ou dans .next/static, si
// une slice du store Redux est dans le payload (PERF-3), ou si la mesure est impossible (port occupé,
// serveur absent, payload introuvable).
// Usage : npm run build && node scripts/measure-gate.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fetchPage, htmlLeaksOf, ko, PAYLOAD_LIMIT_BYTES, rscPayloadOf, staticLeaks, storeSlicesOf } from './measure-lib.mjs';

const PORT = 3100;
const ORIGIN = `http://localhost:${PORT}`;
const PDP = `${ORIGIN}/fr/produit/coffret-coupe-moteur-pompe-1/G140804400`;
const CASES = [
  { name: 'anonyme', cookie: '' },
  { name: 'C1', cookie: 'customerId=C1' },
  { name: 'C2', cookie: 'customerId=C2' },
];

const failures = [];
const fail = (msg) => { failures.push(msg); console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

/** Vrai si le port est libre (un serveur déjà présent fausserait la mesure : build différent). */
function portIsFree(port) {
  return new Promise((resolve) => {
    const probe = createServer().once('error', () => resolve(false)).once('listening', () => probe.close(() => resolve(true)));
    probe.listen(port);
  });
}

async function waitForServer(url, timeoutMs = 60_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      await fetch(url, { redirect: 'manual' });
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return false;
}

// SEC-3 : le bundle d'abord, il ne demande pas de serveur.
const hits = staticLeaks();
if (hits === null) fail('.next/static absent : lancer npm run build avant le garde-fou');
else if (hits.length) fail(`fuites dans .next/static : ${hits.join(', ')}`);
else pass('aucune fuite dans .next/static');

if (!(await portIsFree(PORT))) {
  fail(`port ${PORT} occupé : arrêter le serveur qui l'utilise (le garde-fou démarre le sien sur le build courant)`);
} else {
  const next = join(process.cwd(), 'node_modules', '.bin', 'next');
  const server = spawn(next, ['start', '-p', String(PORT)], { stdio: 'ignore', detached: true });
  try {
    if (!(await waitForServer(PDP))) {
      fail(`serveur de test non démarré sur ${ORIGIN}`);
    } else {
      for (const c of CASES) {
        const { html, status } = await fetchPage(PDP, { cookie: c.cookie, runs: 1 });
        const rsc = Buffer.byteLength(rscPayloadOf(html));
        if (status !== 200) fail(`${c.name} : statut ${status} au lieu de 200`);
        if (rsc === 0) fail(`${c.name} : payload RSC introuvable dans le HTML (mesure impossible)`);
        else if (rsc >= PAYLOAD_LIMIT_BYTES) fail(`${c.name} : payload RSC ${ko(rsc)} (${rsc} o) ≥ seuil ${PAYLOAD_LIMIT_BYTES} o`);
        else pass(`${c.name} : payload RSC ${ko(rsc)} < ${PAYLOAD_LIMIT_BYTES / 1000} kB`);
        const slices = storeSlicesOf(rscPayloadOf(html));
        if (slices.length) fail(`${c.name} : slices du store dans le payload (PERF-3) : ${slices.join(', ')}`);
        else pass(`${c.name} : aucune slice du store dans le payload`);
        const leaks = htmlLeaksOf(html);
        if (leaks.length) fail(`${c.name} : fuites dans le HTML : ${leaks.join(', ')}`);
        else pass(`${c.name} : aucune fuite dans le HTML`);
      }
    }
  } finally {
    // Groupe de processus entier : `next start` peut lancer des processus enfants.
    try { process.kill(-server.pid, 'SIGTERM'); } catch { /* déjà arrêté */ }
  }
}

console.log(failures.length ? `\nGarde-fou measure : ÉCHEC (${failures.length})` : '\nGarde-fou measure : OK');
process.exit(failures.length ? 1 : 0);
