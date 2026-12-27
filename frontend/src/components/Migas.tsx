import { Link } from 'react-router';

interface Miga {
  texto: string;
  a?: string;
}

/** Ruta de navegación: Inicio › Celulares › Galaxy S24 */
export function Migas({ ruta }: { ruta: Miga[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="migas">
      <ol>
        <li>
          <Link to="/">Inicio</Link>
        </li>
        {ruta.map((miga, i) => (
          <li key={miga.texto} aria-current={i === ruta.length - 1 ? 'page' : undefined}>
            {miga.a ? <Link to={miga.a}>{miga.texto}</Link> : miga.texto}
          </li>
        ))}
      </ol>
    </nav>
  );
}
