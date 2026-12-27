import { useState } from 'react';
import { useParams } from 'react-router';
import { BotonFavorito } from '../components/BotonFavorito';
import { Cargando, MensajeError } from '../components/Estados';
import { ImagenProducto } from '../components/ImagenProducto';
import { Migas } from '../components/Migas';
import { Precio } from '../components/Precio';
import { Estrellas } from '../components/Estrellas';
import { ProductGrid } from '../components/ProductGrid';
import { Resenas } from '../components/Resenas';
import { SelectorCantidad } from '../components/SelectorCantidad';
import { useCatalogo } from '../hooks/useCatalogo';
import { useTitulo } from '../hooks/useTitulo';
import { capitalizar, descuento } from '../lib/formato';
import { useAvisos } from '../store/avisos';
import { MAX_CANTIDAD, useCarrito } from '../store/carrito';
import type { Categoria, Producto } from '../types';
import NoEncontrado from './NoEncontrado';
import './DetalleProducto.css';

const RELACIONADOS = 4;
const POCO_STOCK = 5;

const COLORES: Record<string, string> = {
  blanco: '#ffffff',
  negro: '#1b1b1a',
  azul: '#1e5bd8',
  morado: '#7b3fbf',
  rojo: '#d62828',
  gris: '#8a8a8a',
  plata: '#c0c0c0',
  dorado: '#d4af37',
  verde: '#2a9d4b',
  rosa: '#f4a6c1',
  amarillo: '#f2c230',
};

interface PropsDetalle {
  producto: Producto;
  categoria: Categoria | undefined;
  relacionados: Producto[];
}

function Detalle({ producto, categoria, relacionados }: PropsDetalle) {
  useTitulo(producto.nombre);
  const agregar = useCarrito((estado) => estado.agregar);
  const mostrar = useAvisos((estado) => estado.mostrar);

  const colores = Object.keys(producto.imagenes);
  const [color, setColor] = useState(colores[0] ?? null);
  const [cantidad, setCantidad] = useState(1);

  const imagen = (color && producto.imagenes[color]) || producto.imagen;
  const porcentaje = descuento(producto);
  const agotado = producto.stock === 0;
  const especificaciones = Object.entries(producto.especificaciones);

  function alAgregar() {
    agregar(producto.id, cantidad, imagen);
    mostrar(`${producto.nombre} agregado al carrito`);
  }

  return (
    <div className="contenedor detalle">
      <Migas
        ruta={[
          ...(categoria ? [{ texto: categoria.nombre, a: `/categoria/${categoria.id}` }] : []),
          { texto: producto.nombre },
        ]}
      />

      <div className="detalle-principal">
        <div className="detalle-imagen">
          {porcentaje > 0 && <span className="tarjeta-badge">-{porcentaje}%</span>}
          <ImagenProducto src={imagen} alt={producto.nombre} diferida={false} />
        </div>

        <div className="detalle-info">
          {producto.marca && <p className="tarjeta-marca">{producto.marca}</p>}
          <h1 className="titulo">{producto.nombre}</h1>
          <Precio precio={producto.precio} precioOriginal={producto.precioOriginal} grande />
          {producto.valoracion.total > 0 && (
            <a href="#resenas" className="detalle-valoracion">
              <Estrellas promedio={producto.valoracion.promedio} total={producto.valoracion.total} />
            </a>
          )}
          <p className="pequeno">IVA incluido</p>
          <p className={agotado ? 'campo-error' : 'detalle-stock'}>
            {agotado ? 'Agotado' : producto.stock <= POCO_STOCK ? `¡Solo quedan ${producto.stock}!` : 'Disponible'}
          </p>

          {colores.length > 1 && (
            <fieldset className="detalle-colores">
              <legend>
                Color: <strong>{color ? capitalizar(color) : ''}</strong>
              </legend>
              <div>
                {colores.map((nombre) => (
                  <label key={nombre} title={capitalizar(nombre)}>
                    <input
                      type="radio"
                      name="color"
                      className="sr-only"
                      checked={color === nombre}
                      onChange={() => setColor(nombre)}
                    />
                    <span
                      className="detalle-muestra"
                      style={{ background: COLORES[nombre.toLowerCase()] ?? '#dddddd' }}
                    />
                    <span className="sr-only">{capitalizar(nombre)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="detalle-compra">
            <SelectorCantidad cantidad={cantidad} onCambiar={setCantidad}
              maximo={Math.min(producto.stock, MAX_CANTIDAD)}
              etiqueta="Cantidad" />
            <button type="button" className="boton boton-primario detalle-agregar" onClick={alAgregar} disabled={agotado}>
              {agotado ? 'Agotado' : 'Agregar al carrito'}
            </button>
          </div>
          <BotonFavorito id={producto.id} nombre={producto.nombre} conTexto />
        </div>
      </div>

      {especificaciones.length > 0 && (
        <section aria-labelledby="specs-titulo" className="detalle-specs">
          <h2 id="specs-titulo" className="subtitulo">
            Especificaciones
          </h2>
          <dl>
            {especificaciones.map(([nombre, valor]) => (
              <div key={nombre}>
                <dt>{nombre}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <Resenas productoId={producto.id} />

      {relacionados.length > 0 && (
        <section aria-labelledby="relacionados-titulo">
          <h2 id="relacionados-titulo" className="subtitulo detalle-relacionados">
            También te puede interesar
          </h2>
          <ProductGrid productos={relacionados} />
        </section>
      )}
    </div>
  );
}

export default function DetalleProducto() {
  const { id } = useParams();
  const { catalogo, cargando, error, reintentar } = useCatalogo();

  if (cargando) return <Cargando texto="Cargando producto…" />;
  if (error || !catalogo) return <MensajeError mensaje={error ?? ''} onReintentar={reintentar} />;

  const producto = catalogo.productos.find((p) => p.id === Number(id));
  if (!producto) return <NoEncontrado />;

  const categoria = catalogo.categorias.find((c) => c.id === producto.categoria);
  const relacionados = catalogo.productos
    .filter((p) => p.categoria === producto.categoria && p.id !== producto.id)
    .slice(0, RELACIONADOS);

  // key: al cambiar de producto se reinician color y cantidad
  return <Detalle key={producto.id} producto={producto} categoria={categoria} relacionados={relacionados} />;
}
