import type { NextApiRequest, NextApiResponse } from 'next';
import { backend } from '@/lib/backend';
export default async function h(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.json(await backend.price(String(req.query.code), req.cookies.customerId));
}
