// Types publics du produit côté code migré. Ils ne contiennent jamais `internal` (coût, marge,
// payload ERP) : les DTO sont construits par features/product/server/ (D4).

export type CategoryLink = { label: string; url: string };

export type Attribute = { code: string; label: string; value: string; unit: string };

export type ProductView = {
  code: string;
  slug: string;
  name: string;
  brand: string;
  categoryPath: CategoryLink[];
  descriptions: string[];
  attributes: Attribute[];
};

export type PriceView = {
  value: number;
  currency: 'EUR';
  /** Vrai quand le prix dépend du client connecté (jamais dans une réponse publique). */
  personalized: boolean;
  stock: number;
};

export type Media = { url: string; alt: string };

export type RecommendationView = { code: string; slug: string; name: string };
