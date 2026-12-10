import type { NextApiRequest, NextApiResponse } from 'next';
export default function h(req: NextApiRequest, res: NextApiResponse) {
  const count = Number(req.cookies.cartCount ?? 0) + Number(req.body?.qty ?? 0);
  if (req.method === 'POST') res.setHeader('Set-Cookie', `cartCount=${count}; Path=/; SameSite=Lax`);
  res.json({ count });
}
