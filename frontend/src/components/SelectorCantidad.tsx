import { MAX_CANTIDAD } from '../store/carrito';

interface Props {
  cantidad: number;
  onCambiar: (cantidad: number) => void;
  /** Permite bajar a 0 (en el carrito eso elimina el producto) */
  minimo?: number;
  etiqueta: string;
}

export function SelectorCantidad({ cantidad, onCambiar, minimo = 1, etiqueta }: Props) {
  return (
    <div className="cantidad" role="group" aria-label={etiqueta}>
      <button
        type="button"
        onClick={() => onCambiar(cantidad - 1)}
        disabled={cantidad <= minimo}
        aria-label="Quitar una unidad"
      >
        −
      </button>
      <output aria-live="polite">{cantidad}</output>
      <button
        type="button"
        onClick={() => onCambiar(cantidad + 1)}
        disabled={cantidad >= MAX_CANTIDAD}
        aria-label="Agregar una unidad"
      >
        +
      </button>
    </div>
  );
}
