import Link from 'next/link';
import type { NextPageContext } from 'next';
import { api } from '@/lib/http';

type Item = { code: string; slug: string; name: string };

export default function Home({ items }: { items: Item[] }) {
  return (
    <main className="container">
      <h1>PDP Lab</h1>
      <p>Fiches produit de démonstration :</p>
      <ul>
        {items.map((p) => (
          <li key={p.code}><Link href={`/fr/produit/${p.slug}/${p.code}`}>{p.name}</Link></li>
        ))}
      </ul>
    </main>
  );
}
Home.getInitialProps = async (ctx: NextPageContext) => ({ items: await api<Item[]>('/api/products', ctx.req) });
