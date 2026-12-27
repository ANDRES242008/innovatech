import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../../components/Estados';
import { ImagenProducto } from '../../components/ImagenProducto';
import { Paginador } from '../../components/Paginador';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { dinero } from '../../lib/formato';
import type { Pagina, ProductoAdmin } from '../../types';

export default function ProductosAdmin() {
  useTitulo('Productos');
  const [parametros, setParametros] = useSearchParams();
  const [q, setQ] = useState(parametros.get('q') ?? '');
  const { datos, error, recargar } = useRecurso<Pagina<ProductoAdmin>>(`/admin/productos?${parametros}`);

  function filtrar(cambios: Record<string, string>) {
    const nuevos = new URLSearchParams(parametros);
    if (!('pagina' in cambios)) nuevos.delete('pagina');
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) nuevos.set(clave, valor);
      else nuevos.delete(clave);
    }
    setParametros(nuevos);
  }

  function buscar(evento: FormEvent) {
    evento.preventDefault();
    filtrar({ q: q.trim() });
  }

  return (
    <>
      <div className="cuenta-encabezado">
        <h1 className="titulo">Productos</h1>
        <Link to="/admin/productos/nuevo" className="boton boton-primario">
          Nuevo producto
        </Link>
      </div>

      <form className="admin-filtros" onSubmit={buscar}>
        <div className="campo">
          <label htmlFor="filtro-q">Buscar</label>
          <input id="filtro-q" type="search" value={q} onChange={(evento) => setQ(evento.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="filtro-visible">Mostrar</label>
          <select
            id="filtro-visible"
            value={parametros.get('estado') ?? ''}
            onChange={(evento) => filtrar({ estado: evento.target.value })}
          >
            <option value="">Todos</option>
            <option value="activos">A la venta</option>
            <option value="inactivos">Retirados</option>
            <option value="stock-bajo">Stock bajo</option>
          </select>
        </div>
        <button type="submit" className="boton boton-secundario">
          Buscar
        </button>
      </form>

      {error && <MensajeError mensaje={error} onReintentar={recargar} />}
      {!datos && !error && <Cargando texto="Cargando productos…" />}
      {datos?.total === 0 && <Vacio titulo="No hay productos con esos filtros" />}

      {datos && datos.total > 0 && (
        <>
          <div className="admin-tabla" tabIndex={0} role="region" aria-label="Lista de productos">
            <table>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Imagen</span>
                  </th>
                  <th scope="col">Producto</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="numero">Precio</th>
                  <th scope="col" className="numero">Stock</th>
                </tr>
              </thead>
              <tbody>
                {datos.datos.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="admin-miniatura">
                        <ImagenProducto key={p.imagen} src={p.imagen} alt="" />
                      </div>
                    </td>
                    <th scope="row">
                      <Link to={`/admin/productos/${p.id}`}>{p.nombre}</Link>
                    </th>
                    <td>{p.activo ? 'A la venta' : 'Retirado'}</td>
                    <td className="numero">{dinero(p.precio)}</td>
                    <td className="numero">{p.stock}</td>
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
