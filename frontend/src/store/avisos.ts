import { create } from 'zustand';

interface Aviso {
  id: number;
  mensaje: string;
}

interface EstadoAvisos {
  avisos: Aviso[];
  mostrar: (mensaje: string) => void;
  cerrar: (id: number) => void;
}

const DURACION_MS = 2500;
let siguienteId = 1;

/** Mensajes breves tipo "Producto agregado al carrito". */
export const useAvisos = create<EstadoAvisos>()((set) => ({
  avisos: [],
  mostrar: (mensaje) => {
    const id = siguienteId++;
    set((estado) => ({ avisos: [...estado.avisos, { id, mensaje }] }));
    setTimeout(() => {
      set((estado) => ({ avisos: estado.avisos.filter((a) => a.id !== id) }));
    }, DURACION_MS);
  },
  cerrar: (id) => set((estado) => ({ avisos: estado.avisos.filter((a) => a.id !== id) })),
}));
