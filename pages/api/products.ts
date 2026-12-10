import type { NextApiRequest, NextApiResponse } from 'next';
import products from '@/data/products.json';
export default function h(_req: NextApiRequest, res: NextApiResponse) {
  res.json(products.map(({ code, slug, name }) => ({ code, slug, name })));
}
