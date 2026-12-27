import { useCallback, useEffect, useState } from 'react';
import { api, conReintentos, mensajeDe } from '../lib/api';

interface Respuesta<T> {
  ruta: string;
  datos: T | null;
  error: string | null;
}

/**
 * Pide datos a la API y maneja carga, error y reintento.
 * Con `ruta` null no pide nada. Si la ruta cambia (otra página, otro filtro),
 * la respuesta de la petición vieja se descarta.
 */
export function useRecurso<T>(ruta: string | null) {
  const [respuesta, setRespuesta] = useState<Respuesta<T> | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (ruta === null) return;
    let cancelado = false;

    conReintentos(() => api<T>(ruta))
      .then((datos) => {
        if (!cancelado) setRespuesta({ ruta, datos, error: null });
      })
      .catch((fallo: unknown) => {
        if (!cancelado) setRespuesta({ ruta, datos: null, error: mensajeDe(fallo) });
      });

    return () => {
      cancelado = true;
    };
  }, [ruta, intento]);

  const recargar = useCallback(() => setIntento((n) => n + 1), []);

  // Datos de otra ruta no se muestran: serían de otra página u otro pedido
  const vigente = respuesta?.ruta === ruta ? respuesta : null;

  const reemplazar = useCallback(
    (datos: T) => {
      if (ruta !== null) setRespuesta({ ruta, datos, error: null });
    },
    [ruta],
  );

  return {
    datos: vigente?.datos ?? null,
    error: vigente?.error ?? null,
    cargando: ruta !== null && !vigente,
    recargar,
    reemplazar,
  };
}
