/** Titre de la fiche : h1 = nom, puis « marque · Réf. code » (FONC-1). Server Component. */
export default function ProductHeading({ name, brand, code }: { name: string; brand: string; code: string }) {
  return (
    <>
      <h1>{name}</h1>
      <p className="ref">{`${brand} · Réf. ${code}`}</p>
    </>
  );
}
