import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

const AVISO_LENTO_MS = 5000;

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  // El servidor gratuito se duerme tras 15 minutos sin visitas; si tarda, se explica por qué
  const [lento, setLento] = useState(false);
  useEffect(() => {
    const temporizador = setTimeout(() => setLento(true), AVISO_LENTO_MS);
    return () => clearTimeout(temporizador);
  }, []);

  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{texto}</p>
      {lento && <p className="pequeno">El servidor de demostración está despertando. Puede tardar hasta un minuto.</p>}
    </div>
  );
}

export function MensajeError({ mensaje, onReintentar }: { mensaje: string; onReintentar?: () => void }) {
  return (
    <div className="estado" role="alert">
      <p className="subtitulo">Algo salió mal</p>
      <p>{mensaje}</p>
      {onReintentar && (
        <button type="button" className="boton boton-primario" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="estado">
      <p className="subtitulo">{titulo}</p>
      {children}
    </div>
  );
}
