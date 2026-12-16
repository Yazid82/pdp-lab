// Génère les fausses données du backend (déterministe). Lancé une fois ; les JSON sont commités.
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const words = 'outil coupe serrage vis tournevis clé douille perceuse foret acier inox mandrin embout lame poignée moteur roulement joint graisse filtre pompe vanne raccord tuyau câble gaine'.split(' ');
const phrase = (n) => Array.from({ length: n }, () => pick(words)).join(' ');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// Traductions : ~2 200 clés, comme un vrai site e-commerce
const translations = {};
for (const ns of ['common', 'header', 'footer', 'product', 'cart', 'checkout', 'account', 'orders', 'search', 'quotes', 'errors']) {
  for (let i = 0; i < 200; i++) translations[`${ns}.${phrase(2).replace(/ /g, '_')}_${i}`] = phrase(9);
}
Object.assign(translations, {
  'product.addToCart': 'Ajouter au panier', 'product.price': 'Prix', 'product.priceHT': 'HT',
  'product.stock': 'En stock', 'product.outOfStock': 'Rupture', 'product.attributes': 'Caractéristiques',
  'product.description': 'Description', 'product.recommendations': 'Produits similaires',
  'product.yourPrice': 'Votre prix client', 'product.reference': 'Réf.', 'header.cart': 'Panier',
  'header.login': 'Se connecter (client test)', 'header.logout': 'Se déconnecter', 'header.hello': 'Bonjour',
  'footer.legal': 'Mentions légales', 'common.home': 'Accueil',
  'product.quantity': 'Quantité',
  'cart.error.qty': 'La quantité doit être un nombre entier entre 1 et 999.',
  'cart.error.code': 'Code produit invalide.', 'cart.error.form': 'Requête invalide.',
  'cart.error.notFound': 'Ce produit ne peut pas être ajouté au panier.',
  'cart.error.network': 'L’ajout au panier a échoué. Vérifiez votre connexion et réessayez.',
  'product.gallery.thumb': 'Afficher la vue {n}', 'product.breadcrumb': 'Fil d’Ariane',
  'header.megamenu': 'Menu des produits',
  'product.shipping.free': 'Livraison offerte',
  'product.shipping.remaining': 'Plus que {amount} HT pour la livraison offerte',
});
writeFileSync('data/translations-fr.json', JSON.stringify(translations));

// Menu : 12 x 10 x 10 catégories
const menu = Array.from({ length: 12 }, (_, i) => {
  const n1 = `Univers ${i + 1} ${phrase(2)}`;
  return { id: `L1-${i}`, label: n1, url: `/fr/c/${slug(n1)}`, image: `/img/cat-${i}.webp`,
    children: Array.from({ length: 10 }, (_, j) => {
      const n2 = `${phrase(2)} ${i}-${j}`;
      return { id: `L2-${i}-${j}`, label: n2, url: `/fr/c/${slug(n2)}`, promo: phrase(6),
        children: Array.from({ length: 10 }, (_, k) => {
          const n3 = `${phrase(3)} ${i}-${j}-${k}`;
          return { id: `L3-${i}-${j}-${k}`, label: n3, url: `/fr/c/${slug(n3)}`, count: Math.floor(rnd() * 900) };
        }) };
    }) };
});
writeFileSync('data/menu.json', JSON.stringify(menu));

// Produits
const products = Array.from({ length: 20 }, (_, i) => {
  const name = `Coffret ${phrase(3)} ${i + 1}`;
  const code = `G14080${String(4400 + i)}`;
  return {
    code, sku: `C600-${520000 + i}`, name, slug: slug(name), brand: pick(['FACOM', 'STANLEY', 'BOSCH', 'SKF']),
    basePrice: Math.round(20 + rnd() * 300) + 0.99,
    stock: Math.floor(rnd() * 40),
    categoryPath: [{ label: 'Outillage', url: '/fr/c/outillage' }, { label: phrase(2), url: '/fr/c/x' }, { label: phrase(2), url: '/fr/c/y' }],
    descriptions: Array.from({ length: 4 }, () => `<p>${phrase(120)}</p><ul>${Array.from({ length: 6 }, () => `<li>${phrase(10)}</li>`).join('')}</ul>`),
    attributes: Array.from({ length: 30 }, (_, k) => ({ code: `ATTR_${k}`, label: phrase(2), value: phrase(3), unit: pick(['mm', 'kg', '', 'V']) })),
    internal: { erpPayload: phrase(200), supplierCost: Math.round(rnd() * 100), margin: 0.37 },
  };
});
writeFileSync('data/products.json', JSON.stringify(products, null, 1));

// Images produit (module 13, lot V0) : 6 vues PNG 600 × 600 par produit, servies par l'application
// depuis public/img/produits/{code}-{n}.png (lib/backend.ts). Motifs de couleur sans texte (le rendu des
// polices varie selon le système, ce qui gênerait les captures de référence). Elles ne consomment pas
// rnd() : les JSON ci-dessus restent identiques.
const IMG_SIZE = 600;
const IMG_DIR = 'public/img/produits';
const pngChunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const hsl = (h, s, l) => {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
};
const productImage = (index, view) => {
  const hue = (index * 37 + view * 61) % 360;
  const box = 160 + view * 40; // objet centré, plus grand d'une vue à l'autre
  const lo = (IMG_SIZE - box) / 2;
  const hi = lo + box;
  const raw = Buffer.alloc((IMG_SIZE * 3 + 1) * IMG_SIZE);
  for (let y = 0; y < IMG_SIZE; y++) {
    const row = y * (IMG_SIZE * 3 + 1); // octet de filtre 0, puis RVB
    const bg = hsl(hue, 0.35, 0.92 - (0.12 * y) / IMG_SIZE);
    const fg = hsl((hue + 180) % 360, 0.55, 0.4);
    for (let x = 0; x < IMG_SIZE; x++) {
      const c = x >= lo && x < hi && y >= lo && y < hi ? fg : bg;
      raw.set(c, row + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(IMG_SIZE, 0);
  ihdr.writeUInt32BE(IMG_SIZE, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8 bits, RVB, sans entrelacement
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
};
mkdirSync(IMG_DIR, { recursive: true });
products.forEach((p, i) => {
  for (let v = 0; v < 6; v++) writeFileSync(`${IMG_DIR}/${p.code}-${v}.png`, productImage(i, v));
});
console.log('ok');
