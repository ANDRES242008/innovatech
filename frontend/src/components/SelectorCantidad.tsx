import { MAX_CANTIDAD } from '../store/carrito';

interface Props {
  cantidad: number;
  onCambiar: (cantidad: number) => void;
  /** Permite bajar a 0 (en el carrito eso elimina el producto) */
  minimo?: number;
  maximo?: number;
  etiqueta: string;
}

export function SelectorCantidad({ cantidad, onCambiar, minimo = 1, maximo = MAX_CANTIDAD, etiqueta }: Props) {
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
        disabled={cantidad >= maximo}
        aria-label="Agregar una unidad"
      >
        +
      </button>
    </div>
  );
}
