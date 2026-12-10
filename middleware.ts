import { NextResponse, type NextRequest } from 'next/server';
import { cacheControlFor } from '@/shared/http/cacheControl';

// Spec D1 : Cache-Control de la route temporaire selon la présence du cookie customerId.
export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set('Cache-Control', cacheControlFor(request.cookies.get('customerId')?.value));
  return response;
}

export const config = { matcher: '/fr/produit-next/:path*' };
