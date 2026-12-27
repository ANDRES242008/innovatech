import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ItemCarrito } from '../types';

export const MAX_CANTIDAD = 99;

interface EstadoCarrito {
  items: ItemCarrito[];
  agregar: (id: number, cantidad?: number, imagen?: string | null) => void;
  cambiarCantidad: (id: number, cantidad: number) => void;
  quitar: (id: number) => void;
  vaciar: () => void;
}

function limitar(cantidad: number): number {
  if (!Number.isFinite(cantidad)) return 1;
  return Math.min(Math.max(Math.trunc(cantidad), 1), MAX_CANTIDAD);
}

/**
 * Carrito global. Guarda solo id, cantidad e imagen elegida.
 * Nombre y precio siempre salen del catálogo.
 * `persist` lo guarda en localStorage automáticamente.
 */
export const useCarrito = create<EstadoCarrito>()(
  persist(
    (set) => ({
      items: [],

      agregar: (id, cantidad = 1, imagen = null) =>
        set((estado) => {
          const existente = estado.items.find((it) => it.id === id);
          if (!existente) {
            return { items: [...estado.items, { id, cantidad: limitar(cantidad), imagen }] };
          }
          return {
            items: estado.items.map((it) =>
              it.id === id
                ? { ...it, cantidad: limitar(it.cantidad + cantidad), imagen: imagen ?? it.imagen }
                : it,
            ),
          };
        }),

      cambiarCantidad: (id, cantidad) =>
        set((estado) => ({
          items:
            cantidad < 1
              ? estado.items.filter((it) => it.id !== id)
              : estado.items.map((it) => (it.id === id ? { ...it, cantidad: limitar(cantidad) } : it)),
        })),

      quitar: (id) => set((estado) => ({ items: estado.items.filter((it) => it.id !== id) })),

      vaciar: () => set({ items: [] }),
    }),
    { name: 'innovatech-carrito-v2' },
  ),
);

/** Total de unidades en el carrito (para el contador del header). */
export function useUnidadesCarrito(): number {
  return useCarrito((estado) => estado.items.reduce((suma, it) => suma + it.cantidad, 0));
}
