// Faux backend (l'équivalent de l'API Hybris chez Rubix).
// Utilisé par les routes pages/api/* restantes (accueil, connexion) et, côté code migré, par les
// fichiers server-only de features/*/server et shared/ (accès direct, D4). Délais simulés pour un TTFB réaliste.
import products from '@/data/products.json';
import translations from '@/data/translations-fr.json';
import menu from '@/data/menu.json';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Product = (typeof products)[number];

export const CUSTOMERS: Record<string, { id: string; name: string; discount: number; account: string }> = {
  C1: { id: 'C1', name: 'Garage Martin', discount: 0.18, account: 'ACC-001' },
  C2: { id: 'C2', name: 'Usine Durand', discount: 0.32, account: 'ACC-002' },
};

export const backend = {
  async product(code: string) { await wait(120); return products.find((p) => p.code === code) ?? null; },
  // Images locales générées par scripts/generate-data.mjs dans public/img/produits (module 13, lot V0).
  async medias(code: string) {
    await wait(80);
    return Array.from({ length: 6 }, (_, i) => ({ url: `/img/produits/${code}-${i}.png`, alt: `Vue ${i + 1}` }));
  },
  async translations() { await wait(60); return translations as Record<string, string>; },
  async menu() { await wait(90); return menu; },
  // Taille du catalogue (module 17, P2-2) : vérification « catalog » de la route de santé.
  async catalogSize() { await wait(30); return products.length; },
  async user(customerId?: string) { await wait(70); return (customerId && CUSTOMERS[customerId]) || null; },
  async price(code: string, customerId?: string) {
    await wait(150);
    const p = products.find((x) => x.code === code);
    if (!p) return null;
    const c = customerId ? CUSTOMERS[customerId] : undefined;
    const value = c ? Math.round(p.basePrice * (1 - c.discount) * 100) / 100 : p.basePrice;
    return { code, value, currency: 'EUR', personalized: !!c, stock: p.stock };
  },
  async recommendations(code: string) {
    await wait(200);
    return products.filter((p) => p.code !== code).slice(0, 4);
  },
};
