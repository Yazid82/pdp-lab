/** Page « produit inconnu » (404). Server Component. */
export default function NotFound({ title }: { title: string }) {
  return (
    <main className="container">
      <h1>{title}</h1>
    </main>
  );
}
