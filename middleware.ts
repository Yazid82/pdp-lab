import { NextResponse, type NextRequest } from 'next/server';
import { cacheControlFor, type PdpOutcome } from '@/shared/http/cacheControl';
import { PATHNAME_HEADER } from '@/shared/http/backPath';
import { assignRequestId } from '@/shared/log/requestId';
import { canonicalProductPath, PRODUCT_BASE } from '@/features/product/domain/canonical';
import { parseProductParams } from '@/features/product/server/params';
import { getProduct } from '@/features/product/server/product';

export const NOT_FOUND_PATH = `${PRODUCT_BASE}/introuvable`;

type Decision = { outcome: 'page' } | { outcome: 'notFound' } | { outcome: 'redirect'; location: string };

/** Issue d'une requête sur `/fr/produit/…`, décidée avant le rendu. */
async function decide(pathname: string): Promise<Decision> {
  const segments = pathname.slice(PRODUCT_BASE.length).split('/').filter(Boolean);
  if (segments.length !== 2) return { outcome: 'page' }; // pas une PDP : Next répond lui-même
  let slug: string;
  let code: string;
  try {
    [slug, code] = segments.map(decodeURIComponent);
  } catch {
    return { outcome: 'notFound' }; // encodage invalide
  }
  const params = parseProductParams({ slug, code });
  if (!params) return { outcome: 'notFound' }; // STAT-4 : hors schéma, aucun appel au backend
  const product = await getProduct(params.code);
  if (!product) return { outcome: 'notFound' }; // STAT-2
  const location = canonicalProductPath(params, product); // STAT-3 : même règle que la page
  return location ? { outcome: 'redirect', location } : { outcome: 'page' };
}

// D1 : Cache-Control selon la présence du cookie customerId ; 404 en no-store, redirection de slug en
// public, s-maxage=60 (lot 5 des tests, 2026-12-11).
// D13 : le 404 est décidé ici, avant le rendu, pour que le HTML contienne la page « introuvable »
// (notFound() depuis la page renvoie un HTML vide en Next 15.5.29, voir docs/architecture.md).
// Lot 5 : la redirection de slug est aussi décidée ici (le produit est déjà lu), avec son propre
// Cache-Control ; la page garde redirect() en filet, avec la même fonction canonicalProductPath.
// L16 : le chemin demandé est transmis au rendu dans un en-tête de requête, toujours réécrit ici
// (une valeur envoyée par le client est écrasée). Le Header en fait le retour après connexion.
// Module 18 (O1) : un identifiant de requête (UUID) est posé de la même façon dans `x-request-id`, pour
// les logs du rendu et de la server action ; il n'est jamais recopié dans la réponse (cache public, D3).
// L17a : l'URL temporaire /fr/produit-next/* est redirigée par next.config.js (B3), avant ce middleware.
export async function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  assignRequestId(headers); // module 18, O1 : pour les logs seulement, jamais dans la réponse (D3)
  const decision = await decide(request.nextUrl.pathname);
  const response =
    decision.outcome === 'notFound'
      ? NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404, request: { headers } })
      : decision.outcome === 'redirect'
        ? NextResponse.redirect(new URL(decision.location, request.url), 307)
        : NextResponse.next({ request: { headers } });
  const outcome: PdpOutcome = decision.outcome;
  response.headers.set('Cache-Control', cacheControlFor(request.cookies.get('customerId')?.value, outcome));
  return response;
}

export const config = { matcher: '/fr/produit/:path*', runtime: 'nodejs' };
