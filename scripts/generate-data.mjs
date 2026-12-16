// Génère les fausses données du backend (déterministe). Lancé une fois ; les JSON sont commités.
import { writeFileSync } from 'node:fs';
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
console.log('ok');
