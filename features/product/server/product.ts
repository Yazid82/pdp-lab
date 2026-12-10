import 'server-only';
import { cache } from 'react';
import { backend, type Product } from '@/lib/backend';
import type { Media, PriceView, ProductView, RecommendationView } from '@/features/product/domain/types';

// Accès direct au backend (D4) : pas d'appel HTTP vers le serveur lui-même (S1, P1).
// Chaque fonction renvoie un DTO construit champ par champ : `internal` (coût, marge, ERP) et
// `basePrice` ne sortent jamais d'ici.

function toProductView(p: Product): ProductView {
  return {
    code: p.code,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    categoryPath: p.categoryPath.map(({ label, url }) => ({ label, url })),
    descriptions: [...p.descriptions],
    attributes: p.attributes.map(({ code, label, value, unit }) => ({ code, label, value, unit })),
  };
}

/** Produit par code, une fois par requête (la page et generateMetadata le partagent). */
export const getProduct = cache(async (code: string): Promise<ProductView | null> => {
  const p = await backend.product(code);
  return p ? toProductView(p) : null;
});

export async function getMedias(code: string): Promise<Media[]> {
  const medias = await backend.medias(code);
  return medias.map(({ url, alt }) => ({ url, alt }));
}

/** Prix public sans client, prix personnalisé avec un client connu. */
export async function getPrice(code: string, customerId: string | null): Promise<PriceView | null> {
  const price = await backend.price(code, customerId ?? undefined);
  if (!price) return null;
  return { value: price.value, currency: 'EUR', personalized: price.personalized, stock: price.stock };
}

export async function getRecommendations(code: string): Promise<RecommendationView[]> {
  const recos = await backend.recommendations(code);
  return recos.map(({ code: c, slug, name }) => ({ code: c, slug, name }));
}
