// Mesure ce que la page envoie au navigateur. Marche avant (Pages Router) et après (App Router).
// Usage : npm run measure -- <url> [--cookie "customerId=C1"] [--runs 5]
// Les mesures viennent de scripts/measure-lib.mjs, partagé avec le garde-fou (scripts/measure-gate.mjs).
import { fetchPage, htmlLeaksOf, ko, nextDataOf, rscPayloadOf, staticLeaks, storeSlicesOf } from './measure-lib.mjs';

const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://localhost:3000/fr/produit/coffret-coupe-moteur-pompe-1/G140804400';
const cookie = args.includes('--cookie') ? args[args.indexOf('--cookie') + 1] : '';
const runs = args.includes('--runs') ? Number(args[args.indexOf('--runs') + 1]) : 5;

const { html, status, headers, ttfbs } = await fetchPage(url, { cookie, runs });
const nextData = nextDataOf(html);
const rsc = rscPayloadOf(html);

console.log(`\nURL      ${url}${cookie ? `  (cookie: ${cookie})` : ''}`);
console.log(`Statut   ${status}   Cache-Control: ${headers.get('cache-control') ?? '-'}`);
console.log(`TTFB     médiane ${ttfbs[Math.floor(ttfbs.length / 2)].toFixed(0)} ms sur ${runs} passes`);
console.log(`HTML     ${ko(Buffer.byteLength(html))}`);
if (nextData) {
  console.log(`__NEXT_DATA__  ${ko(Buffer.byteLength(nextData))}  (seuil d'alerte Next : 128 kB)`);
  const d = JSON.parse(nextData);
  const state = d.props?.initialReduxState;
  if (state) {
    const sizes = Object.entries(state).map(([k, v]) => [k, Buffer.byteLength(JSON.stringify(v))]).sort((a, b) => b[1] - a[1]);
    console.log('  par slice :'); for (const [k, s] of sizes.slice(0, 10)) console.log(`    ${k.padEnd(12)} ${ko(s)}`);
  }
}
if (rsc) console.log(`Payload RSC    ${ko(Buffer.byteLength(rsc))}`);
if (rsc) {
  // PERF-3 : aucune slice du store Redux ne doit partir dans le payload.
  const slices = storeSlicesOf(rsc);
  console.log(slices.length ? `⚠ Slices du store dans le payload : ${slices.join(', ')}` : '✓ Aucune slice du store dans le payload');
}

// SEC-1 : motifs cherchés dans le HTML (scripts compris).
const found = htmlLeaksOf(html);
console.log(found.length ? `⚠ Fuites dans le HTML : ${found.join(', ')}` : '✓ Aucune fuite connue détectée dans le HTML');

// SEC-3 (D12) : le build local ne doit embarquer ni secret ni donnée interne dans .next/static.
const hits = staticLeaks();
if (hits === null) {
  console.log('? .next/static absent : lancer npm run build pour vérifier le bundle');
} else {
  console.log(hits.length ? `⚠ Fuites dans .next/static : ${hits.join(', ')}` : '✓ Aucune fuite connue détectée dans .next/static');
}
