import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { backend } from '@/lib/backend';

/** Client connecté tel que la page le voit : jamais `account` (SEC-4, S9). */
export type Customer = { id: string; name: string };

// Le cookie est posé par /api/login (identité simulée, R4) : il est validé avant tout usage.
const customerIdSchema = z.string().regex(/^[A-Z0-9]{1,16}$/);

/** Client du cookie `customerId`, une fois par requête ; null en anonyme ou si le cookie est invalide. */
export const getCustomer = cache(async (): Promise<Customer | null> => {
  const store = await cookies();
  const parsed = customerIdSchema.safeParse(store.get('customerId')?.value);
  if (!parsed.success) return null;
  const user = await backend.user(parsed.data);
  return user ? { id: user.id, name: user.name } : null;
});
