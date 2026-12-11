import { NextResponse, type NextRequest } from 'next/server';
import { cacheControlFor } from '@/shared/http/cacheControl';
import { PATHNAME_HEADER } from '@/shared/http/backPath';
import { parseProductParams } from '@/features/product/server/params';
import { getProduct } from '@/features/product/server/product';

const BASE = '/fr/produit';
export const NOT_FOUND_PATH = `${BASE}/introuvable`;

/** Vrai si le chemin est une PDP (`/fr/produit/<slug>/<code>`) dont le produit n'existe pas. */
async function isUnknownProduct(pathname: string): Promise<boolean> {
  const segments = pathname.slice(BASE.length).split('/').filter(Boolean);
  if (segments.length !== 2) return false; // pas une PDP : Next répond lui-même
  let slug: string;
  let code: string;
  try {
    [slug, code] = segments.map(decodeURIComponent);
  } catch {
    return true; // encodage invalide
  }
  const params = parseProductParams({ slug, code });
  if (!params) return true; // STAT-4 : hors schéma, aucun appel au backend
  return (await getProduct(params.code)) === null; // STAT-2
}

// D1 : Cache-Control selon la présence du cookie customerId.
// D13 : le 404 est décidé ici, avant le rendu, pour que le HTML contienne la page « introuvable »
// (notFound() depuis la page renvoie un HTML vide en Next 15.5.29, voir docs/architecture.md).
// L16 : le chemin demandé est transmis au rendu dans un en-tête de requête, toujours réécrit ici
// (une valeur envoyée par le client est écrasée). Le Header en fait le retour après connexion.
// L17a : l'URL temporaire /fr/produit-next/* est redirigée par next.config.js (B3), avant ce middleware.
export async function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  const response = (await isUnknownProduct(request.nextUrl.pathname))
    ? NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404, request: { headers } })
    : NextResponse.next({ request: { headers } });
  response.headers.set('Cache-Control', cacheControlFor(request.cookies.get('customerId')?.value));
  return response;
}

export const config = { matcher: '/fr/produit/:path*', runtime: 'nodejs' };
