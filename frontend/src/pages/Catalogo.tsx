import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { Migas } from '../components/Migas';
import { PanelFiltros } from '../components/PanelFiltros';
import { ProductGrid } from '../components/ProductGrid';
import { useCatalogo } from '../hooks/useCatalogo';
import { useTitulo } from '../hooks/useTitulo';
import { contarMarcas, filtrar, ordenar } from '../lib/filtros';
import type { Filtros, Orden, Producto } from '../types';
import NoEncontrado from './NoEncontrado';
import './Catalogo.css';

const POR_PAGINA = 24;

const ORDENES: { valor: Orden; texto: string }[] = [
  { valor: 'relevancia', texto: 'Relevancia' },
  { valor: 'precio-asc', texto: 'Precio: menor a mayor' },
  { valor: 'precio-desc', texto: 'Precio: mayor a menor' },
  { valor: 'descuento', texto: 'Mayor descuento' },
  { valor: 'nombre', texto: 'Nombre (A–Z)' },
];

function numero(texto: string | null): number | null {
  if (texto === null || texto === '') return null;
  const n = Number(texto);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Convierte la URL (?q=...&marca=...&min=...) en un objeto de filtros. */
function leerFiltros(params: URLSearchParams): Filtros {
  return {
    consulta: params.get('q') ?? '',
    marcas: params.getAll('marca'),
    precioMin: numero(params.get('min')),
    precioMax: numero(params.get('max')),
    soloOfertas: params.get('ofertas') === '1',
  };
}

function leerOrden(params: URLSearchParams): Orden {
  const valor = params.get('orden');
  return ORDENES.some((o) => o.valor === valor) ? (valor as Orden) : 'relevancia';
}

/** Lista con botón "Mostrar más". Su estado se reinicia cuando cambia `key`. */
function ListaPaginada({ productos }: { productos: Producto[] }) {
  const [limite, setLimite] = useState(POR_PAGINA);
  const visibles = productos.slice(0, limite);

  return (
    <>
      <ProductGrid productos={visibles} />
      {limite < productos.length && (
        <div className="catalogo-mas">
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => setLimite((n) => n + POR_PAGINA)}
          >
            Mostrar más ({productos.length - limite} restantes)
          </button>
        </div>
      )}
    </>
  );
}

export default function Catalogo() {
  const { categoriaId } = useParams();
  const [params, setParams] = useSearchParams();
  const { catalogo, cargando, error, reintentar } = useCatalogo();

  const filtros = useMemo(() => leerFiltros(params), [params]);
  const orden = leerOrden(params);

  const categoria = catalogo?.categorias.find((c) => c.id === categoriaId);

  // Productos de la categoría (o todos), antes de aplicar filtros
  const base = useMemo(() => {
    if (!catalogo) return [];
    return categoriaId
      ? catalogo.productos.filter((p) => p.categoria === categoriaId)
      : catalogo.productos;
  }, [catalogo, categoriaId]);

  const marcas = useMemo(() => contarMarcas(base), [base]);
  const resultados = useMemo(() => ordenar(filtrar(base, filtros), orden), [base, filtros, orden]);

  const titulo = filtros.consulta
    ? `Resultados para “${filtros.consulta}”`
    : (categoria?.nombre ?? 'Todos los productos');
  useTitulo(titulo);

  /** Escribe los cambios en la URL. La URL es la única fuente de verdad de los filtros. */
  function actualizar(cambios: Partial<Filtros> & { orden?: Orden }) {
    const nuevos = new URLSearchParams(params);
    const poner = (clave: string, valor: string | null) => {
      if (valor) nuevos.set(clave, valor);
      else nuevos.delete(clave);
    };

    if ('marcas' in cambios) {
      nuevos.delete('marca');
      cambios.marcas?.forEach((marca) => nuevos.append('marca', marca));
    }
    if ('precioMin' in cambios) poner('min', cambios.precioMin?.toString() ?? null);
    if ('precioMax' in cambios) poner('max', cambios.precioMax?.toString() ?? null);
    if ('soloOfertas' in cambios) poner('ofertas', cambios.soloOfertas ? '1' : null);
    if (cambios.orden) poner('orden', cambios.orden === 'relevancia' ? null : cambios.orden);

    setParams(nuevos, { replace: true });
  }

  function limpiar() {
    const nuevos = new URLSearchParams();
    if (filtros.consulta) nuevos.set('q', filtros.consulta);
    setParams(nuevos, { replace: true });
  }

  if (cargando) return <Cargando texto="Cargando productos…" />;
  if (error) return <MensajeError mensaje={error} onReintentar={reintentar} />;
  if (categoriaId && !categoria) return <NoEncontrado />;

  const claveLista = `${categoriaId ?? 'todos'}?${params.toString()}`;

  return (
    <div className="contenedor catalogo">
      <Migas ruta={[{ texto: categoria?.nombre ?? 'Productos' }]} />

      <div className="catalogo-encabezado">
        <h1 className="titulo">{titulo}</h1>
        <p className="pequeno" role="status">
          {resultados.length} {resultados.length === 1 ? 'producto' : 'productos'}
        </p>
      </div>

      <div className="catalogo-cuerpo">
        <aside className="catalogo-lateral" aria-label="Filtros">
          {/* En móvil los filtros van plegados; en escritorio el CSS los muestra siempre */}
          <details className="catalogo-plegable">
            <summary className="boton boton-secundario">Filtros</summary>
            <PanelFiltros
              key={`${categoriaId}-${filtros.precioMin}-${filtros.precioMax}`}
              filtros={filtros}
              marcas={marcas}
              onCambiar={actualizar}
              onLimpiar={limpiar}
            />
          </details>
        </aside>

        <section aria-label="Resultados">
          <div className="catalogo-orden">
            <label htmlFor="orden">Ordenar por</label>
            <select
              id="orden"
              value={orden}
              onChange={(evento) => actualizar({ orden: evento.target.value as Orden })}
            >
              {ORDENES.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.texto}
                </option>
              ))}
            </select>
          </div>

          {resultados.length === 0 ? (
            <Vacio titulo="No encontramos productos">
              <p>Prueba con otros filtros o revisa la ortografía.</p>
              <button type="button" className="boton boton-primario" onClick={limpiar}>
                Quitar filtros
              </button>
            </Vacio>
          ) : (
            <ListaPaginada key={claveLista} productos={resultados} />
          )}
        </section>
      </div>
    </div>
  );
}
