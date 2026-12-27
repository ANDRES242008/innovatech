import { useMemo } from 'react';
import { redondear } from '../lib/formato';
import { useCarrito } from '../store/carrito';
import type { ItemCarrito, Producto } from '../types';
import { useCatalogo } from './useCatalogo';

export const TASA_IVA = 0.13;

export interface LineaCarrito extends ItemCarrito {
  producto: Producto;
  imagenMostrada: string;
  subtotal: number;
  /** Mensaje si no hay existencias para la cantidad pedida */
  problema: string | null;
}

/**
 * Une el carrito (id + cantidad) con los datos del catálogo
 * y calcula los totales. Los precios mostrados ya incluyen IVA.
 */
export function useDetalleCarrito() {
  const items = useCarrito((estado) => estado.items);
  const { catalogo, cargando, error, reintentar } = useCatalogo();

  const lineas = useMemo<LineaCarrito[]>(() => {
    if (!catalogo) return [];
    const porId = new Map(catalogo.productos.map((p) => [p.id, p]));
    return items.flatMap((item) => {
      const producto = porId.get(item.id);
      if (!producto) return []; // producto que ya no existe en el catálogo
      return [
        {
          ...item,
          producto,
          imagenMostrada: item.imagen ?? producto.imagen,
          subtotal: redondear(producto.precio * item.cantidad),
          problema:
            producto.stock === 0
              ? 'Agotado'
              : item.cantidad > producto.stock
                ? `Solo quedan ${producto.stock}`
                : null,
        },
      ];
    });
  }, [catalogo, items]);

  const total = redondear(lineas.reduce((suma, linea) => suma + linea.subtotal, 0));
  const unidades = lineas.reduce((suma, linea) => suma + linea.cantidad, 0);
  const iva = total - total / (1 + TASA_IVA);

  const hayProblemas = lineas.some((linea) => linea.problema !== null);

  return { hayProblemas, lineas, total, unidades, iva, cargando, error, reintentar };
}
