// Types de scripts/measure-lib.mjs, pour les tests TypeScript (allowJs est désactivé).
export const PAYLOAD_LIMIT_BYTES: number;
export const HTML_LEAKS: Record<string, string>;
export const STATIC_LEAKS: string[];
export const STORE_SLICE_SIGNATURES: Record<string, string>;
export function storeSlicesOf(payload: string): string[];
export function ko(n: number): string;
export function fetchPage(
  url: string,
  options?: { cookie?: string; runs?: number },
): Promise<{ html: string; status: number; headers: Headers; ttfbs: number[] }>;
export function nextDataOf(html: string): string;
export function rscPayloadOf(html: string): string;
export function htmlLeaksOf(html: string): string[];
export function staticLeaks(root?: string): string[] | null;
