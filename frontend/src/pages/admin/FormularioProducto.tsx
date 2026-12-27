import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Campo } from '../../components/Campo';
import { Cargando, MensajeError } from '../../components/Estados';
import { ImagenProducto } from '../../components/ImagenProducto';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { ErrorApi, api, mensajeDe } from '../../lib/api';
import { refrescarCatalogo } from '../../lib/catalogo';
import { useAvisos } from '../../store/avisos';
import type { Categoria, ProductoAdmin } from '../../types';
import { subirImagen } from './subirImagen';

/** Los números se guardan como texto mientras se escriben: "12." es un paso válido hacia "12.5". */
const aNumero = (texto: string) => (texto.trim() === '' ? null : Number(texto));

interface Props {
  producto: ProductoAdmin | null; // null = nuevo
  categorias: Categoria[];
}

function Formulario({ producto, categorias }: Props) {
  const navegar = useNavigate();
  const mostrar = useAvisos((estado) => estado.mostrar);

  const [nombre, setNombre] = useState(producto?.nombre ?? '');
  const [marca, setMarca] = useState(producto?.marca ?? '');
  const [categoria, setCategoria] = useState(producto?.categoria ?? '');
  const [precio, setPrecio] = useState(producto ? String(producto.precio) : '');
  const [precioOriginal, setPrecioOriginal] = useState(producto?.precioOriginal ? String(producto.precioOriginal) : '');
  const [stock, setStock] = useState(producto ? String(producto.stock) : '');
  const [imagen, setImagen] = useState(producto?.imagen ?? '');
  const [activo, setActivo] = useState(producto?.activo ?? true);
  const [specs, setSpecs] = useState(
    Object.entries(producto?.especificaciones ?? {}).map(([clave, valor], id) => ({ id, clave, valor })),
  );
  const [siguienteId, setSiguienteId] = useState(specs.length);

  const [errores, setErrores] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  function mostrarFallo(fallo: unknown) {
    const detalles = fallo instanceof ErrorApi ? fallo.detalles : {};
    setErrores(detalles);
    setGeneral(mensajeDe(fallo));
  }

  async function alElegirArchivo(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = ''; // permite elegir el mismo archivo otra vez
    if (!archivo) return;
    setOcupado(true);
    setGeneral(null);
    try {
      setImagen(await subirImagen(archivo));
    } catch (fallo) {
      mostrarFallo(fallo);
    } finally {
      setOcupado(false);
    }
  }

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setOcupado(true);
    try {
      await api(producto ? `/admin/productos/${producto.id}` : '/admin/productos', {
        metodo: producto ? 'PUT' : 'POST',
        cuerpo: {
          nombre,
          marca: marca.trim() || null,
          categoria,
          precio: aNumero(precio),
          precioOriginal: aNumero(precioOriginal),
          stock: aNumero(stock),
          imagen: imagen.trim(),
          activo,
          especificaciones: Object.fromEntries(
            specs.filter((s) => s.clave.trim() && s.valor.trim()).map((s) => [s.clave.trim(), s.valor.trim()]),
          ),
          ...(producto && { stockLeido: producto.stock }),
        },
      });
      await refrescarCatalogo();
      mostrar('Producto guardado');
      navegar('/admin/productos');
    } catch (fallo) {
      mostrarFallo(fallo);
      setOcupado(false);
      window.scrollTo({ top: 0 });
    }
  }

  const cambiarSpec = (id: number, cambio: { clave?: string; valor?: string }) =>
    setSpecs((lista) => lista.map((s) => (s.id === id ? { ...s, ...cambio } : s)));

  return (
    <form className="cuenta-seccion admin-formulario" onSubmit={alEnviar} noValidate>
      {general && (
        <p className="acceso-error" role="alert">
          {general}
        </p>
      )}

      <Campo etiqueta="Nombre" value={nombre} error={errores.nombre} onChange={(e) => setNombre(e.target.value)} />
      <div className="admin-pareja">
        <Campo
          etiqueta="Marca (opcional)"
          value={marca}
          error={errores.marca}
          onChange={(e) => setMarca(e.target.value)}
        />
        <div className="campo">
          <label htmlFor="producto-categoria">Categoría</label>
          <select
            id="producto-categoria"
            value={categoria}
            aria-invalid={errores.categoria ? true : undefined}
            onChange={(e) => setCategoria(e.target.value)}
          >
            <option value="">Selecciona…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          {errores.categoria && <p className="campo-error">{errores.categoria}</p>}
        </div>
      </div>

      <div className="admin-pareja">
        <Campo
          etiqueta="Precio (USD, con IVA)"
          type="number"
          step="0.01"
          min="0.5"
          value={precio}
          error={errores.precio}
          onChange={(e) => setPrecio(e.target.value)}
        />
        <Campo
          etiqueta="Precio anterior (opcional)"
          type="number"
          step="0.01"
          ayuda="Si lo llenas, se muestra como oferta."
          value={precioOriginal}
          error={errores.precioOriginal}
          onChange={(e) => setPrecioOriginal(e.target.value)}
        />
        <Campo
          etiqueta="Existencias"
          type="number"
          min="0"
          value={stock}
          error={errores.stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </div>

      <div className="admin-imagen">
        <div className="admin-vista">
          <ImagenProducto key={imagen} src={imagen} alt="Vista previa" />
        </div>
        <div>
          <Campo
            etiqueta="Imagen"
            placeholder="/images/laptops/ejemplo.webp"
            value={imagen}
            error={errores.imagen}
            onChange={(e) => setImagen(e.target.value)}
          />
          <div className="campo">
            <label htmlFor="producto-archivo">O subir un archivo</label>
            <input
              id="producto-archivo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={ocupado}
              onChange={alElegirArchivo}
            />
          </div>
        </div>
      </div>

      <fieldset className="admin-specs">
        <legend className="cuenta-subtitulo">Especificaciones</legend>
        {specs.map((s) => (
          <div key={s.id}>
            <input
              aria-label="Característica"
              placeholder="Memoria"
              value={s.clave}
              onChange={(e) => cambiarSpec(s.id, { clave: e.target.value })}
            />
            <input
              aria-label={`Valor de ${s.clave || 'la característica'}`}
              placeholder="16 GB"
              value={s.valor}
              onChange={(e) => cambiarSpec(s.id, { valor: e.target.value })}
            />
            <button
              type="button"
              className="boton-texto cuenta-eliminar"
              aria-label={`Quitar ${s.clave || 'característica'}`}
              onClick={() => setSpecs((lista) => lista.filter((x) => x.id !== s.id))}
            >
              Quitar
            </button>
          </div>
        ))}
        {errores.especificaciones && <p className="campo-error">{errores.especificaciones}</p>}
        <button
          type="button"
          className="boton-texto"
          onClick={() => {
            setSpecs((lista) => [...lista, { id: siguienteId, clave: '', valor: '' }]);
            setSiguienteId((n) => n + 1);
          }}
        >
          Agregar característica
        </button>
      </fieldset>

      <label className="admin-casilla">
        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />A la venta
      </label>
      <p className="pequeno">
        Un producto retirado desaparece de la tienda, pero sigue en los pedidos donde se compró.
      </p>

      <div className="cuenta-acciones">
        <button type="submit" className="boton boton-primario" disabled={ocupado}>
          {ocupado ? 'Espera…' : 'Guardar'}
        </button>
        <Link to="/admin/productos" className="boton boton-secundario">
          Volver
        </Link>
      </div>
    </form>
  );
}

export default function FormularioProducto() {
  const { id } = useParams(); // sin id: producto nuevo
  useTitulo(id ? 'Editar producto' : 'Nuevo producto');
  const producto = useRecurso<ProductoAdmin>(id ? `/admin/productos/${encodeURIComponent(id)}` : null);
  const categorias = useRecurso<Categoria[]>('/categorias');

  const error = producto.error ?? categorias.error;
  if (error) {
    return (
      <MensajeError
        mensaje={error}
        onReintentar={() => {
          producto.recargar();
          categorias.recargar();
        }}
      />
    );
  }
  if (producto.cargando || !categorias.datos) return <Cargando />;

  return (
    <>
      <h1 className="titulo">{id ? 'Editar producto' : 'Nuevo producto'}</h1>
      <Formulario key={id ?? 'nuevo'} producto={producto.datos} categorias={categorias.datos} />
    </>
  );
}
