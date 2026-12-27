import { Link } from 'react-router';
import { Cargando, MensajeError } from '../../components/Estados';
import { Insignia } from '../../components/Pedido';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { dinero } from '../../lib/formato';
import type { EstadoPedido } from '../../types';
import { GraficaVentas } from './GraficaVentas';
import type { Dia } from './GraficaVentas';

interface DatosResumen {
  dias: number;
  ventas: number;
  pedidos: number;
  ticketPromedio: number;
  clientes: number;
  porEstado: { estado: EstadoPedido; total: number }[];
  porDia: Dia[];
  masVendidos: { id: number; nombre: string; unidades: number }[];
  stockBajo: { id: number; nombre: string; stock: number }[];
}

export default function Resumen() {
  useTitulo('Panel');
  const { datos, error, recargar } = useRecurso<DatosResumen>('/admin/resumen');

  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;
  if (!datos) return <Cargando texto="Calculando cifras…" />;

  const cifras: [string, string][] = [
    ['Ventas', dinero(datos.ventas)],
    ['Pedidos pagados', String(datos.pedidos)],
    ['Compra promedio', dinero(datos.ticketPromedio)],
    ['Clientes registrados', String(datos.clientes)],
  ];

  return (
    <>
      <h1 className="titulo">Últimos {datos.dias} días</h1>

      <dl className="admin-cifras">
        {cifras.map(([nombre, valor]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>

      <section className="cuenta-seccion" aria-labelledby="ventas-dia">
        <h2 id="ventas-dia" className="subtitulo">
          Ventas por día
        </h2>
        <GraficaVentas dias={datos.porDia} />
      </section>

      <div className="admin-columnas">
        <section className="cuenta-seccion" aria-labelledby="por-estado">
          <h2 id="por-estado" className="subtitulo">
            Pedidos por estado
          </h2>
          <ul className="admin-lista">
            {datos.porEstado.map(({ estado, total }) => (
              <li key={estado}>
                <Link to={`/admin/pedidos?estado=${estado}`}>
                  <Insignia estado={estado} />
                </Link>
                <strong>{total}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="cuenta-seccion" aria-labelledby="mas-vendidos">
          <h2 id="mas-vendidos" className="subtitulo">
            Más vendidos
          </h2>
          {datos.masVendidos.length === 0 && <p className="pequeno">Sin ventas en este periodo.</p>}
          <ol className="admin-lista">
            {datos.masVendidos.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/productos/${p.id}`}>{p.nombre}</Link>
                <strong>{p.unidades}</strong>
              </li>
            ))}
          </ol>
        </section>

        <section className="cuenta-seccion" aria-labelledby="stock-bajo">
          <h2 id="stock-bajo" className="subtitulo">
            Stock bajo
          </h2>
          {datos.stockBajo.length === 0 && <p className="pequeno">Todo con existencias suficientes.</p>}
          <ul className="admin-lista">
            {datos.stockBajo.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/productos/${p.id}`}>{p.nombre}</Link>
                <strong>{p.stock}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
