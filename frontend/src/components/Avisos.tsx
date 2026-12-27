import { useAvisos } from '../store/avisos';

/** Mensajes flotantes. aria-live hace que los lectores de pantalla los anuncien. */
export function Avisos() {
  const avisos = useAvisos((estado) => estado.avisos);

  return (
    <div className="avisos" role="status" aria-live="polite">
      {avisos.map((aviso) => (
        <div key={aviso.id} className="aviso">
          {aviso.mensaje}
        </div>
      ))}
    </div>
  );
}
