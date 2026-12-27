import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface EstadoFavoritos {
  ids: number[];
  alternar: (id: number) => void;
}

export const useFavoritos = create<EstadoFavoritos>()(
  persist(
    (set) => ({
      ids: [],
      alternar: (id) =>
        set((estado) => ({
          ids: estado.ids.includes(id) ? estado.ids.filter((x) => x !== id) : [...estado.ids, id],
        })),
    }),
    { name: 'innovatech-favoritos' },
  ),
);

export function useEsFavorito(id: number): boolean {
  return useFavoritos((estado) => estado.ids.includes(id));
}
