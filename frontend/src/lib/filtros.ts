import type { Filtros, Orden, Producto } from '../types';
import { descuento, esOferta, normalizar } from './formato';

export const SIN_MARCA = 'Otras';

export const FILTROS_VACIOS: Filtros = {
  consulta: '',
  marcas: [],
  precioMin: null,
  precioMax: null,
  soloOfertas: false,
};

export function marcaDe(producto: Producto): string {
  return producto.marca ?? SIN_MARCA;
}

/**
 * Busca por nombre, marca y categoría. Todas las palabras deben aparecer.
 * Devuelve los resultados ordenados por relevancia.
 */
export function buscar(productos: Producto[], consulta: string): Producto[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return productos;

  const frase = palabras.join(' ');
  const conPuntos: { producto: Producto; puntos: number }[] = [];

  for (const producto of productos) {
    const nombre = normalizar(producto.nombre);
    const texto = `${nombre} ${normalizar(marcaDe(producto))} ${normalizar(producto.categoria)}`;
    if (!palabras.every((palabra) => texto.includes(palabra))) continue;

    let puntos = 0;
    if (nombre.startsWith(palabras[0])) puntos += 2;
    if (nombre.includes(frase)) puntos += 1;
    conPuntos.push({ producto, puntos });
  }

  return conPuntos
    .sort((a, b) => b.puntos - a.puntos || a.producto.nombre.localeCompare(b.producto.nombre))
    .map((r) => r.producto);
}

export function filtrar(productos: Producto[], filtros: Filtros): Producto[] {
  const base = buscar(productos, filtros.consulta);
  return base.filter((p) => {
    if (filtros.marcas.length > 0 && !filtros.marcas.includes(marcaDe(p))) return false;
    if (filtros.precioMin !== null && p.precio < filtros.precioMin) return false;
    if (filtros.precioMax !== null && p.precio > filtros.precioMax) return false;
    if (filtros.soloOfertas && !esOferta(p)) return false;
    return true;
  });
}

/** Devuelve una copia ordenada. Nunca modifica la lista original. */
export function ordenar(productos: Producto[], orden: Orden): Producto[] {
  const copia = [...productos];
  switch (orden) {
    case 'precio-asc':
      return copia.sort((a, b) => a.precio - b.precio);
    case 'precio-desc':
      return copia.sort((a, b) => b.precio - a.precio);
    case 'descuento':
      return copia.sort((a, b) => descuento(b) - descuento(a));
    case 'nombre':
      return copia.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    default:
      return copia;
  }
}

/** Marcas presentes en la lista, con cuántos productos tiene cada una. */
export function contarMarcas(productos: Producto[]): { marca: string; total: number }[] {
  const conteo = new Map<string, number>();
  for (const p of productos) {
    const marca = marcaDe(p);
    conteo.set(marca, (conteo.get(marca) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([marca, total]) => ({ marca, total }))
    .sort((a, b) => {
      if (a.marca === SIN_MARCA) return 1;
      if (b.marca === SIN_MARCA) return -1;
      return b.total - a.total || a.marca.localeCompare(b.marca);
    });
}

export function hayFiltrosActivos(filtros: Filtros): boolean {
  return (
    filtros.marcas.length > 0 ||
    filtros.precioMin !== null ||
    filtros.precioMax !== null ||
    filtros.soloOfertas
  );
}
