import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { NOMBRE_ESTADO } from '../lib/estados';
import { dinero, fecha } from '../lib/formato';
import type { EstadoPedido, Pedido } from '../types';
import { ImagenProducto } from './ImagenProducto';
import '../pages/Cuenta.css';
import './Pedido.css';

export function Insignia({ estado }: { estado: EstadoPedido }) {
  return <span className={`insignia insignia-${estado.toLowerCase()}`}>{NOMBRE_ESTADO[estado]}</span>;
}

/** Pasos de la compra: Carrito > Envío > Pago > Confirmación. */
export function PasosCompra({ actual }: { actual: 1 | 2 | 3 | 4 }) {
  return (
    <ol className="pasos" aria-label="Pasos de la compra">
      {['Carrito', 'Envío', 'Pago', 'Confirmación'].map((nombre, i) => (
        <li
          key={nombre}
          className={i + 1 <= actual ? 'hecho' : undefined}
          aria-current={i + 1 === actual ? 'step' : undefined}
        >
          {nombre}
        </li>
      ))}
    </ol>
  );
}

function Seguimiento({ fechas }: { fechas: Pedido['fechas'] }) {
  const pasos: [string, string | null][] = fechas.cancelado
    ? [
        ['Creado', fechas.creado],
        ...(fechas.pagado ? ([['Pagado', fechas.pagado]] as [string, string][]) : []),
        ['Cancelado', fechas.cancelado],
        ...(fechas.reembolsado ? ([['Reembolsado', fechas.reembolsado]] as [string, string][]) : []),
      ]
    : [
        ['Creado', fechas.creado],
        ['Pagado', fechas.pagado],
        ['Enviado', fechas.enviado],
        ['Entregado', fechas.entregado],
      ];
  return (
    <ol className="seguimiento" aria-label="Seguimiento">
      {pasos.map(([nombre, cuando]) => (
        <li key={nombre} className={cuando ? 'hecho' : undefined}>
          <strong>{nombre}</strong>
          <span className="pequeno">{cuando ? fecha(cuando) : 'Pendiente'}</span>
        </li>
      ))}
    </ol>
  );
}

/** Contenido completo de un pedido. Lo usan la página del cliente y el panel. */
export function ContenidoPedido({ pedido, children }: { pedido: Pedido; children?: ReactNode }) {
  const { entrega } = pedido;
  return (
    <>
      <section className="cuenta-seccion">
        <Seguimiento fechas={pedido.fechas} />
      </section>

      <div className="pedido-cuerpo">
        <section className="cuenta-seccion" aria-labelledby="pedido-productos">
          <h2 id="pedido-productos" className="subtitulo">
            Productos
          </h2>
          <ul className="pedido-items">
            {pedido.items.map((item) => (
              <li key={item.productoId}>
                <div className="pedido-imagen">
                  <ImagenProducto src={item.imagen} alt="" />
                </div>
                <div>
                  <Link to={`/producto/${item.productoId}`}>{item.nombre}</Link>
                  <p className="pequeno">
                    {item.cantidad} × {dinero(item.precioUnitario)}
                  </p>
                </div>
                <span>{dinero(item.subtotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <aside className="resumen" aria-label="Resumen del pedido">
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{dinero(pedido.subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{pedido.envio === 0 ? 'Gratis' : dinero(pedido.envio)}</dd>
            </div>
            <div className="resumen-total">
              <dt>Total</dt>
              <dd>{dinero(pedido.total)}</dd>
            </div>
          </dl>
          <p className="pequeno">Incluye {dinero(pedido.iva)} de IVA (13%).</p>
          <div>
            <h2 className="cuenta-subtitulo">Entrega</h2>
            <p>{entrega.nombre}</p>
            <p>{entrega.telefono}</p>
            <p>
              {entrega.direccion}, {entrega.departamento}
            </p>
            {entrega.referencias && <p className="pequeno">{entrega.referencias}</p>}
          </div>
          {children}
        </aside>
      </div>
    </>
  );
}
