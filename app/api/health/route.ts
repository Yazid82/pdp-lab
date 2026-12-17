import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { backend } from '@/lib/backend';
import { getProduct } from '@/features/product/server/product';
import { checkHealth, HEALTH_CACHE_CONTROL, parseProbe } from '@/shared/health/health';

// Route de santé (module 17, P2). Route fine : elle branche les vraies dépendances, par le même chemin
// que l'application (getProduct, backend), sur la logique pure de shared/health/health.ts.
// Hors du matcher du middleware (/fr/produit/:path*) : ni Cache-Control public, ni cookie (P2-6).

export const dynamic = 'force-dynamic';

/** Produit connu du catalogue, lu par la sonde de disponibilité. */
const KNOWN_PRODUCT = 'G140804400';
const CHECK_TIMEOUT_MS = 2000;

/** Route de santé : `?probe=live` (vivacité) ou disponibilité par défaut. */
export async function GET(request: Request): Promise<Response> {
  const probe = parseProbe(new URL(request.url).searchParams);
  const { httpStatus, body } = await checkHealth(probe, {
    product: () => getProduct(KNOWN_PRODUCT),
    translations: () => backend.translations(),
    catalogSize: () => backend.catalogSize(),
    buildId: () => readFile(join(process.cwd(), '.next', 'BUILD_ID'), 'utf8'),
    timeoutMs: CHECK_TIMEOUT_MS,
  });
  return Response.json(body, { status: httpStatus, headers: { 'Cache-Control': HEALTH_CACHE_CONTROL } });
}
