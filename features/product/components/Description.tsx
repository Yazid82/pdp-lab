/** Description du produit. Le HTML vient du backend et est considéré comme de confiance (D6, R3). */
export default function Description({ title, descriptions }: { title: string; descriptions: string[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {descriptions.map((html, i) => (
        <div key={i} dangerouslySetInnerHTML={{ __html: html }} />
      ))}
    </section>
  );
}
