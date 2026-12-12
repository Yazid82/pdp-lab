// Mesures partagées par scripts/measure.mjs (affichage) et scripts/measure-gate.mjs (garde-fou de
// npm run check) : les deux mesurent exactement la même chose.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Seuil du payload envoyé au client (README, D8) : 128 kB, comme l'alerte de Next (128 000 octets). */
export const PAYLOAD_LIMIT_BYTES = 128_000;

/** SEC-1 : motifs cherchés dans le HTML (scripts compris), avec leur libellé. */
export const HTML_LEAKS = {
  'clientSecret': 'sk_live_',
  'données internes produit': 'supplierCost',
  'payload ERP': 'erpPayload',
  'marge': 'margin"',
  'IP du visiteur': 'userIp',
};

/** SEC-3 (D12) : motifs cherchés dans .next/static, servi tel quel au navigateur. */
export const STATIC_LEAKS = ['sk_live_', 'supplierCost'];

/**
 * PERF-3 : une signature par slice de premier niveau du store Redux (`lib/store.ts`). Si l'une apparaît
 * dans le payload, la slice a été sérialisée vers le client. Chaque signature est une clé (avec ses
 * guillemets et ses deux-points) présente dans l'état initial de sa slice ; `scripts/measure-lib.test.ts`
 * vérifie qu'aucune slice n'en manque et que chaque signature figure bien dans sa slice. Les slices
 * `claims` et `register` sont des constantes (`empty()` dans `lib/store.ts`) : leur signature contient une
 * valeur. Mots écartés, présents dans le payload légitime : "medias" (galerie), "recommendations" (testid).
 */
export const STORE_SLICE_SIGNATURES = {
  config: '"clientAuthInfos":',
  root: '"cart":{"count":',
  menus: '"categories":',
  header: '"menuProducts":',
  products: '"recommendations":',
  checkout: '"deliveryModes":',
  orders: '"filters":{"from":',
  quotes: '"draft":',
  wishlist: '"lists":',
  myAccount: '"contacts":',
  approvals: '"pending":[',
  claims: '"list":[],"form":',
  register: '"step":0,"form":',
};

/**
 * Slices du store trouvées dans `payload`. Les antislashs sont retirés d'abord : dans le payload RSC, le
 * JSON est échappé dans des chaînes JS (`\"clientAuthInfos\":`).
 */
export function storeSlicesOf(payload) {
  const plain = payload.replace(/\\/g, '');
  return Object.entries(STORE_SLICE_SIGNATURES).filter(([, sig]) => plain.includes(sig)).map(([name]) => name);
}

export const ko = (n) => `${(n / 1024).toFixed(1)} Ko`;

/** Charge `url` `runs` fois (sans suivre les redirections) ; renvoie la dernière réponse et les TTFB triés. */
export async function fetchPage(url, { cookie = '', runs = 5 } = {}) {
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
  return { html, status, headers, ttfbs };
}

/** Contenu de `__NEXT_DATA__` (Pages Router), '' sinon. */
export function nextDataOf(html) {
  return html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)?.[1] ?? '';
}

/** Payload RSC inline (App Router) : les morceaux de `self.__next_f.push(...)`, '' sinon. */
export function rscPayloadOf(html) {
  return [...html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)].map((m) => m[1]).join('');
}

/** Libellés des fuites trouvées dans le HTML. */
export function htmlLeaksOf(html) {
  return Object.entries(HTML_LEAKS).filter(([, s]) => html.includes(s)).map(([k]) => k);
}

/** Fichiers de .next/static qui contiennent un motif interdit ; null si le build est absent. */
export function staticLeaks(root = process.cwd()) {
  const dir = join(root, '.next', 'static');
  if (!existsSync(dir)) return null;
  const hits = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else {
        const text = readFileSync(p, 'utf8');
        for (const s of STATIC_LEAKS) if (text.includes(s)) hits.push(`${relative(root, p)} (${s})`);
      }
    }
  };
  walk(dir);
  return hits;
}
