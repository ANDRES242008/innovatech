import { useCallback, useEffect, useState } from 'react';
import { alCambiarCatalogo, cargarCatalogo, catalogoEnCache } from '../lib/catalogo';
import type { Catalogo } from '../types';

interface Resultado {
  catalogo: Catalogo | null;
  cargando: boolean;
  error: string | null;
  reintentar: () => void;
}

export function useCatalogo(): Resultado {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(catalogoEnCache);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => alCambiarCatalogo(setCatalogo), []);

  useEffect(() => {
    if (catalogo) return;
    let cancelado = false;

    cargarCatalogo()
      .then((datos) => {
        if (!cancelado) setCatalogo(datos);
      })
      .catch(() => {
        if (!cancelado) setError('No se pudo cargar el catálogo. Revisa tu conexión.');
      });

    // Si el componente desaparece antes de que llegue la respuesta, no tocar su estado
    return () => {
      cancelado = true;
    };
  }, [catalogo, intento]);

  const reintentar = useCallback(() => {
    setError(null);
    setIntento((n) => n + 1);
  }, []);

  return { catalogo, cargando: !catalogo && !error, error, reintentar };
}
