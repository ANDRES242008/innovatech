/** Valoración de solo lectura. Las estrellas son decoración; el texto lo lee el lector de pantalla. */
export function Estrellas({ promedio, total }: { promedio: number; total?: number }) {
  return (
    <span className="estrellas">
      <span className="estrellas-dibujo" aria-hidden="true">
        ★★★★★
        <span style={{ width: `${(promedio / 5) * 100}%` }}>★★★★★</span>
      </span>
      <span className="sr-only">{promedio.toFixed(1)} de 5 estrellas</span>
      {total !== undefined && (
        <span className="pequeno">
          ({total}
          <span className="sr-only"> {total === 1 ? 'reseña' : 'reseñas'}</span>)
        </span>
      )}
    </span>
  );
}
