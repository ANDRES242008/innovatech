import { useEffect } from 'react';

/** Cambia el título de la pestaña del navegador. */
export function useTitulo(titulo: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | INNOVATECH` : 'INNOVATECH';
  }, [titulo]);
}
