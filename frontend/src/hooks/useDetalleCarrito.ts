import { useMemo } from 'react';
import { useCarrito } from '../store/carrito';
import type { ItemCarrito, Producto } from '../types';
import { useCatalogo } from './useCatalogo';

export const TASA_IVA = 0.13;

export interface LineaCarrito extends ItemCarrito {
  producto: Producto;
  imagenMostrada: string;
  subtotal: number;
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
          subtotal: producto.precio * item.cantidad,
        },
      ];
    });
  }, [catalogo, items]);

  const total = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
  const unidades = lineas.reduce((suma, linea) => suma + linea.cantidad, 0);
  const iva = total - total / (1 + TASA_IVA);

  return { lineas, total, unidades, iva, cargando, error, reintentar };
}
