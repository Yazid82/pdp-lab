import type { Attribute } from '@/features/product/domain/types';

/** Tableau des caractéristiques. Server Component. */
export default function Attributes({ title, attributes }: { title: string; attributes: Attribute[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <table className="attrs">
        <tbody>
          {attributes.map((a) => (
            <tr key={a.code}>
              <th>{a.label}</th>
              <td>{`${a.value} ${a.unit}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
