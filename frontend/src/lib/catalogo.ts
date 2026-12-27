import type { Catalogo, Categoria, Producto } from '../types';
import { api, conReintentos } from './api';

const POR_PAGINA = 100; // máximo que permite la API

interface PaginaProductos {
  datos: Producto[];
  paginas: number;
}

let cache: Catalogo | null = null;
let promesa: Promise<Catalogo> | null = null;

type Oyente = (catalogo: Catalogo) => void;
const oyentes = new Set<Oyente>();

/** Avisa cuando el catálogo se vuelve a descargar. Devuelve la función para dejar de escuchar. */
export function alCambiarCatalogo(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Catálogo ya descargado, o null si todavía no. */
export function catalogoEnCache(): Catalogo | null {
  return cache;
}

const pedirPagina = (pagina: number) =>
  api<PaginaProductos>(`/productos?porPagina=${POR_PAGINA}&pagina=${pagina}`);

/**
 * La API entrega los productos por páginas. El catálogo es pequeño (290),
 * así que se descargan todas y se filtra en el navegador: el filtrado y el
 * autocompletado quedan instantáneos.
 */
async function descargar(): Promise<Catalogo> {
  const [categorias, primera] = await Promise.all([api<Categoria[]>('/categorias'), pedirPagina(1)]);

  const numerosRestantes = Array.from({ length: primera.paginas - 1 }, (_, i) => i + 2);
  const restantes = await Promise.all(numerosRestantes.map(pedirPagina));

  return { categorias, productos: [primera, ...restantes].flatMap((pagina) => pagina.datos) };
}

/**
 * Descarga el catálogo una sola vez. Las siguientes llamadas
 * reutilizan la misma promesa, aunque vengan de páginas distintas.
 */
export function cargarCatalogo(): Promise<Catalogo> {
  if (!promesa) {
    promesa = conReintentos(descargar)
      .then((datos) => {
        cache = datos;
        return datos;
      })
      .catch((error: unknown) => {
        promesa = null; // permite reintentar
        throw error;
      });
  }
  return promesa;
}

/**
 * Descarga el catálogo de nuevo: después de una compra (cambió el stock), de una
 * reseña o de editar un producto. Si falla, se conserva el que ya había.
 */
export async function refrescarCatalogo(): Promise<void> {
  try {
    const datos = await descargar();
    cache = datos;
    promesa = Promise.resolve(datos);
    oyentes.forEach((avisar) => avisar(datos));
  } catch {
    // sin conexión: se sigue con los datos anteriores
  }
}
