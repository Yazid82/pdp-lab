// Mesure ce que la page envoie au navigateur. Marche avant (Pages Router) et après (App Router).
// Usage : npm run measure -- <url> [--cookie "customerId=C1"] [--runs 5]
const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith('http')) ?? 'http://localhost:3000/fr/produit/coffret-coupe-moteur-pompe-1/G140804400';
const cookie = args.includes('--cookie') ? args[args.indexOf('--cookie') + 1] : '';
const runs = args.includes('--runs') ? Number(args[args.indexOf('--runs') + 1]) : 5;
const ko = (n) => `${(n / 1024).toFixed(1)} Ko`;

const ttfbs = [];
let html = '', status = 0, headers;
for (let i = 0; i < runs; i++) {
  const t0 = performance.now();
  const res = await fetch(url, { headers: cookie ? { cookie } : {}, redirect: 'manual' });
  const reader = res.body.getReader();
  const first = await reader.read();
  ttfbs.push(performance.now() - t0);
  let body = Buffer.from(first.value ?? []);
  for (;;) { const { done, value } = await reader.read(); if (done) break; body = Buffer.concat([body, Buffer.from(value)]); }
  html = body.toString('utf8'); status = res.status; headers = res.headers;
}
ttfbs.sort((a, b) => a - b);

const nextData = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)?.[1] ?? '';
const rsc = [...html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)].map((m) => m[1]).join('');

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

// SEC-1 : motifs cherchés dans le HTML (scripts compris).
const leaks = {
  'clientSecret': 'sk_live_',
  'données internes produit': 'supplierCost',
  'payload ERP': 'erpPayload',
  'marge': 'margin"',
  'IP du visiteur': 'userIp',
};
const found = Object.entries(leaks).filter(([, s]) => html.includes(s)).map(([k]) => k);
console.log(found.length ? `⚠ Fuites dans le HTML : ${found.join(', ')}` : '✓ Aucune fuite connue détectée dans le HTML');

// SEC-3 (D12) : le build local ne doit embarquer ni secret ni donnée interne dans .next/static,
// servi tel quel au navigateur.
const { existsSync, readdirSync, readFileSync } = await import('node:fs');
const { join, relative } = await import('node:path');
const STATIC_DIR = join(process.cwd(), '.next', 'static');
const STATIC_LEAKS = ['sk_live_', 'supplierCost'];
if (!existsSync(STATIC_DIR)) {
  console.log('? .next/static absent : lancer npm run build pour vérifier le bundle');
} else {
  const hits = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else {
        const text = readFileSync(p, 'utf8');
        for (const s of STATIC_LEAKS) if (text.includes(s)) hits.push(`${relative(process.cwd(), p)} (${s})`);
      }
    }
  };
  walk(STATIC_DIR);
  console.log(hits.length ? `⚠ Fuites dans .next/static : ${hits.join(', ')}` : '✓ Aucune fuite connue détectée dans .next/static');
}
