interface Props {
  pagina: number;
  paginas: number;
  onCambiar: (pagina: number) => void;
}

export function Paginador({ pagina, paginas, onCambiar }: Props) {
  if (paginas <= 1) return null;
  return (
    <nav className="paginador" aria-label="Páginas">
      <button
        type="button"
        className="boton boton-secundario"
        disabled={pagina <= 1}
        onClick={() => onCambiar(pagina - 1)}
      >
        Anterior
      </button>
      <span aria-live="polite">
        Página {pagina} de {paginas}
      </span>
      <button
        type="button"
        className="boton boton-secundario"
        disabled={pagina >= paginas}
        onClick={() => onCambiar(pagina + 1)}
      >
        Siguiente
      </button>
    </nav>
  );
}
