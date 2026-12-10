import type { NextApiRequest, NextApiResponse } from 'next';
import { backend } from '@/lib/backend';
export default async function h(_req: NextApiRequest, res: NextApiResponse) { res.json(await backend.translations()); }
