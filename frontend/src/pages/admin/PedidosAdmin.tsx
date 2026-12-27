import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../../components/Estados';
import { Paginador } from '../../components/Paginador';
import { Insignia } from '../../components/Pedido';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { NOMBRE_ESTADO } from '../../lib/estados';
import { dinero, fecha } from '../../lib/formato';
import type { Pagina, PedidoAdmin } from '../../types';

export default function PedidosAdmin() {
  useTitulo('Pedidos');
  // Filtros en la URL, igual que en el catálogo
  const [parametros, setParametros] = useSearchParams();
  const [numero, setNumero] = useState(parametros.get('numero') ?? '');
  const { datos, error, recargar } = useRecurso<Pagina<PedidoAdmin>>(`/admin/pedidos?${parametros}`);

  function filtrar(cambios: Record<string, string>) {
    const nuevos = new URLSearchParams(parametros);
    if (!('pagina' in cambios)) nuevos.delete('pagina'); // otro filtro: volver a la página 1
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) nuevos.set(clave, valor);
      else nuevos.delete(clave);
    }
    setParametros(nuevos);
  }

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    filtrar({ numero: numero.trim() });
  }

  return (
    <>
      <h1 className="titulo">Pedidos</h1>
      <form className="admin-filtros" onSubmit={buscar}>
        <div className="campo">
          <label htmlFor="filtro-estado">Estado</label>
          <select
            id="filtro-estado"
            value={parametros.get('estado') ?? ''}
            onChange={(evento) => filtrar({ estado: evento.target.value })}
          >
            <option value="">Todos</option>
            {Object.entries(NOMBRE_ESTADO).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-numero">Número</label>
          <input
            id="filtro-numero"
            placeholder="INV-000012"
            value={numero}
            onChange={(evento) => setNumero(evento.target.value)}
          />
        </div>
        <button type="submit" className="boton boton-secundario">
          Buscar
        </button>
      </form>

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {!datos && !error && <Cargando texto="Cargando pedidos…" />}
      {datos?.total === 0 && <Vacio titulo="No hay pedidos con esos filtros" />}

      {datos && datos.total > 0 && (
        <>
          <div className="admin-tabla" tabIndex={0} role="region" aria-label="Lista de pedidos">
            <table>
              <thead>
                <tr>
                  <th scope="col">Pedido</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="numero">Total</th>
                </tr>
              </thead>
              <tbody>
                {datos.datos.map((pedido) => (
                  <tr key={pedido.id}>
                    <th scope="row">
                      <Link to={`/admin/pedidos/${pedido.id}`}>{pedido.numero}</Link>
                    </th>
                    <td>{pedido.cliente.nombre}</td>
                    <td>{fecha(pedido.fechas.creado)}</td>
                    <td>
                      <Insignia estado={pedido.estado} />
                    </td>
                    <td className="numero">{dinero(pedido.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginador
            pagina={datos.pagina}
            paginas={datos.paginas}
            onCambiar={(pagina) => filtrar({ pagina: String(pagina) })}
          />
        </>
      )}
    </>
  );
}
