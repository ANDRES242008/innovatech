import type { Producto } from '../types';

const formatoDinero = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** 1200 -> "$1,200.00" */
export function dinero(valor: number): string {
  return formatoDinero.format(valor);
}

/** Porcentaje de descuento redondeado. 0 si no hay oferta. */
export function descuento(producto: Pick<Producto, 'precio' | 'precioOriginal'>): number {
  const { precio, precioOriginal } = producto;
  if (!precioOriginal || precioOriginal <= precio) return 0;
  return Math.round((1 - precio / precioOriginal) * 100);
}

export function esOferta(producto: Pick<Producto, 'precio' | 'precioOriginal'>): boolean {
  return descuento(producto) > 0;
}

/** Minúsculas y sin acentos, para comparar texto: "Audífonos" -> "audifonos" */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** "blanco" -> "Blanco" */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
