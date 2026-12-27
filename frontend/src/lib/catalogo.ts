import type { Catalogo } from '../types';

const RUTA = '/data/productos.json';

let cache: Catalogo | null = null;
let promesa: Promise<Catalogo> | null = null;

/** Catálogo ya descargado, o null si todavía no. */
export function catalogoEnCache(): Catalogo | null {
  return cache;
}

/**
 * Descarga el catálogo una sola vez. Las siguientes llamadas
 * reutilizan la misma promesa, aunque vengan de páginas distintas.
 */
export function cargarCatalogo(): Promise<Catalogo> {
  if (!promesa) {
    promesa = fetch(RUTA)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        return respuesta.json() as Promise<Catalogo>;
      })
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
