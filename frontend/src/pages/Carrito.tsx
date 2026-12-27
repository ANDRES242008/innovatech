import { Link } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { IconoBasura } from '../components/Iconos';
import { ImagenProducto } from '../components/ImagenProducto';
import { SelectorCantidad } from '../components/SelectorCantidad';
import { useDetalleCarrito } from '../hooks/useDetalleCarrito';
import { useTitulo } from '../hooks/useTitulo';
import { dinero } from '../lib/formato';
import { useCarrito } from '../store/carrito';
import './Carrito.css';

export default function Carrito() {
  useTitulo('Mi carrito');
  const { lineas, total, unidades, iva, hayProblemas, cargando, error, reintentar } = useDetalleCarrito();
  const cambiarCantidad = useCarrito((estado) => estado.cambiarCantidad);
  const quitar = useCarrito((estado) => estado.quitar);
  const vaciar = useCarrito((estado) => estado.vaciar);

  if (cargando) return <Cargando texto="Cargando carrito…" />;
  if (error) return <MensajeError mensaje={error} onReintentar={reintentar} />;

  if (lineas.length === 0) {
    return (
      <div className="contenedor">
        <h1 className="titulo carrito-titulo">Mi carrito</h1>
        <Vacio titulo="Tu carrito está vacío">
          <p>Agrega productos para verlos aquí.</p>
          <Link to="/productos" className="boton boton-primario">
            Ver productos
          </Link>
        </Vacio>
      </div>
    );
  }

  return (
    <div className="contenedor carrito">
      <h1 className="titulo carrito-titulo">Mi carrito</h1>

      <ul className="carrito-lista" aria-label="Productos en el carrito">
        {lineas.map((linea) => (
          <li key={linea.id} className="carrito-item">
            <Link to={`/producto/${linea.id}`} className="carrito-imagen" tabIndex={-1} aria-hidden="true">
              <ImagenProducto src={linea.imagenMostrada} alt="" />
            </Link>
            <div className="carrito-info">
              <Link to={`/producto/${linea.id}`} className="carrito-nombre">
                {linea.producto.nombre}
              </Link>
              <p className="pequeno">{dinero(linea.producto.precio)} c/u</p>
              {linea.problema && <p className="campo-error">{linea.problema}</p>}
              <SelectorCantidad
                cantidad={linea.cantidad}
                onCambiar={(cantidad) => cambiarCantidad(linea.id, cantidad)}
                etiqueta={`Cantidad de ${linea.producto.nombre}`}
              />
            </div>
            <div className="carrito-derecha">
              <p className="carrito-subtotal">{dinero(linea.subtotal)}</p>
              <button
                type="button"
                className="boton-texto carrito-quitar"
                onClick={() => quitar(linea.id)}
                aria-label={`Eliminar ${linea.producto.nombre} del carrito`}
              >
                <IconoBasura /> Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      <aside className="resumen" aria-labelledby="resumen-titulo">
        <h2 id="resumen-titulo" className="subtitulo">
          Resumen
        </h2>
        <dl>
          <div>
            <dt>Productos ({unidades})</dt>
            <dd>{dinero(total)}</dd>
          </div>
          <div>
            <dt>Envío</dt>
            <dd>Se calcula al pagar</dd>
          </div>
          <div className="resumen-total">
            <dt>Subtotal</dt>
            <dd>{dinero(total)}</dd>
          </div>
        </dl>
        <p className="pequeno">Incluye {dinero(iva)} de IVA (13%).</p>
        {hayProblemas ? (
          <p className="campo-error" role="alert">
            Ajusta las cantidades marcadas para continuar.
          </p>
        ) : (
          <Link to="/checkout" className="boton boton-primario">
            Proceder al pago
          </Link>
        )}
        <Link to="/productos" className="boton boton-secundario">
          Seguir comprando
        </Link>
        <button type="button" className="boton-texto" onClick={vaciar}>
          Vaciar carrito
        </button>
      </aside>
    </div>
  );
}
