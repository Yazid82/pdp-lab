import type { NextApiRequest, NextApiResponse } from 'next';
import { backend } from '@/lib/backend';
export default async function h(req: NextApiRequest, res: NextApiResponse) {
  const p = await backend.product(String(req.query.code));
  if (!p) return res.status(404).json(null);
  res.json(p); // renvoie TOUT l'objet, y compris les champs internes
}
