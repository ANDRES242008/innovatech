import { useState } from 'react';
import { Link } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { Paginador } from '../components/Paginador';
import { Insignia } from '../components/Pedido';
import { useRecurso } from '../hooks/useRecurso';
import { useTitulo } from '../hooks/useTitulo';
import { dinero, fecha } from '../lib/formato';
import type { Pagina, Pedido } from '../types';

export default function Pedidos() {
  useTitulo('Mis pedidos');
  const [pagina, setPagina] = useState(1);
  const { datos, error, recargar } = useRecurso<Pagina<Pedido>>(`/pedidos?pagina=${pagina}`);

  return (
    <div className="contenedor pedido-pagina">
      <h1 className="titulo">Mis pedidos</h1>

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {!datos && !error && <Cargando texto="Cargando pedidos…" />}

      {datos?.total === 0 && (
        <Vacio titulo="Aún no tienes pedidos">
          <Link to="/productos" className="boton boton-primario">
            Ver productos
          </Link>
        </Vacio>
      )}

      {datos && datos.total > 0 && (
        <>
          <ul className="pedido-lista">
            {datos.datos.map((pedido) => (
              <li key={pedido.id}>
                <Link to={`/pedidos/${pedido.id}`}>
                  <span className="pedido-fila">
                    <strong>{pedido.numero}</strong>
                    <Insignia estado={pedido.estado} />
                  </span>
                  <span>{pedido.items.map((it) => `${it.cantidad} × ${it.nombre}`).join(', ')}</span>
                  <span className="pedido-fila">
                    <span className="pequeno">{fecha(pedido.fechas.creado)}</span>
                    <strong>{dinero(pedido.total)}</strong>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Paginador pagina={datos.pagina} paginas={datos.paginas} onCambiar={setPagina} />
        </>
      )}
    </div>
  );
}
