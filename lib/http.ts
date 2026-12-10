// Client HTTP utilisé côté serveur ET côté client (comme le client axios de Rubix).
import type { IncomingMessage } from 'http';

export function baseUrl(req?: IncomingMessage) {
  if (typeof window !== 'undefined') return '';
  const host = req?.headers.host ?? 'localhost:3000';
  return `http://${host}`;
}

export async function api<T>(path: string, req?: IncomingMessage): Promise<T> {
  const headers: Record<string, string> = {};
  if (req?.headers.cookie) headers.cookie = req.headers.cookie; // on relaie la session
  const res = await fetch(baseUrl(req) + path, { headers });
  if (res.status === 404) return null as T;
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

export function readCookie(name: string, req?: IncomingMessage) {
  const raw = req ? req.headers.cookie ?? '' : typeof document !== 'undefined' ? document.cookie : '';
  const m = raw.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}
