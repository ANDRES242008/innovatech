import { Link } from 'react-router';
import { Vacio } from '../components/Estados';
import { useTitulo } from '../hooks/useTitulo';

export default function NoEncontrado() {
  useTitulo('Página no encontrada');

  return (
    <div className="contenedor">
      <Vacio titulo="No encontramos esta página">
        <p>El enlace puede estar roto o el producto ya no existe.</p>
        <Link to="/" className="boton boton-primario">
          Volver al inicio
        </Link>
      </Vacio>
    </div>
  );
}
