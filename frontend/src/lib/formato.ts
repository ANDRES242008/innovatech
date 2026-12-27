import type { Producto } from '../types';

const formatoDinero = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** 1200 -> "$1,200.00" */
export function dinero(valor: number): string {
  return formatoDinero.format(valor);
}

const formatoFecha = new Intl.DateTimeFormat('es-SV', { dateStyle: 'medium', timeStyle: 'short' });

/** "2026-12-27T20:01:00Z" -> "27 dic 2026, 2:01 p. m." (en la hora del navegador) */
export function fecha(iso: string): string {
  return formatoFecha.format(new Date(iso));
}

/** Evita errores como 19.989999999999998 al sumar precios. */
export function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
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
