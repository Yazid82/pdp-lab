// Connexion simulée : /api/login?customer=C1 (ou C2), /api/login?logout=1
import type { NextApiRequest, NextApiResponse } from 'next';
export default function h(req: NextApiRequest, res: NextApiResponse) {
  const back = String(req.query.back ?? '/');
  if (req.query.logout) res.setHeader('Set-Cookie', 'customerId=; Path=/; Max-Age=0');
  else res.setHeader('Set-Cookie', `customerId=${req.query.customer ?? 'C1'}; Path=/; HttpOnly; SameSite=Lax`);
  res.redirect(302, back);
}
