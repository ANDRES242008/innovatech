/** Minúsculas y sin acentos: "Audífonos Sony" -> "audifonos sony" */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Porcentaje de descuento redondeado; 0 si no hay oferta. */
export function calcularDescuento(precio: number, precioOriginal: number | null): number {
  if (!precioOriginal || precioOriginal <= precio) return 0;
  return Math.round((1 - precio / precioOriginal) * 100);
}

/** Texto en el que se busca un producto. */
export function textoDeBusqueda(nombre: string, marca: string | null, categoria: string): string {
  return normalizar(`${nombre} ${marca ?? ''} ${categoria}`);
}
