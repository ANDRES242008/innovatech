import { Link } from 'react-router';
import { descuento } from '../lib/formato';
import { useAvisos } from '../store/avisos';
import { useCarrito } from '../store/carrito';
import type { Producto } from '../types';
import { BotonFavorito } from './BotonFavorito';
import { ImagenProducto } from './ImagenProducto';
import { Estrellas } from './Estrellas';
import { Precio } from './Precio';

interface Props {
  producto: Producto;
}

export function ProductCard({ producto }: Props) {
  const agregar = useCarrito((estado) => estado.agregar);
  const mostrar = useAvisos((estado) => estado.mostrar);
  const porcentaje = descuento(producto);

  function alAgregar() {
    agregar(producto.id, 1, producto.imagen);
    mostrar(`${producto.nombre} agregado al carrito`);
  }

  return (
    <article className="tarjeta">
      {porcentaje > 0 && (
        <span className="tarjeta-badge">
          <span className="sr-only">Descuento de </span>-{porcentaje}%
        </span>
      )}
      <BotonFavorito id={producto.id} nombre={producto.nombre} />

      <Link to={`/producto/${producto.id}`} className="tarjeta-enlace">
        <div className="tarjeta-imagen">
          <ImagenProducto src={producto.imagen} alt="" />
        </div>
        {producto.marca && <p className="tarjeta-marca">{producto.marca}</p>}
        <h3 className="tarjeta-nombre">{producto.nombre}</h3>
        {producto.valoracion.total > 0 && <Estrellas promedio={producto.valoracion.promedio} total={producto.valoracion.total} />}
      </Link>

      <Precio precio={producto.precio} precioOriginal={producto.precioOriginal} />

      <button type="button" className="boton boton-primario" onClick={alAgregar} disabled={producto.stock === 0}>
        {producto.stock === 0 ? 'Agotado' : 'Agregar'}
        <span className="sr-only"> {producto.nombre} al carrito</span>
      </button>
    </article>
  );
}
