import type { Producto } from '../types';
import { ProductCard } from './ProductCard';

interface Props {
  productos: Producto[];
}

export function ProductGrid({ productos }: Props) {
  return (
    <ul className="cuadricula">
      {productos.map((producto) => (
        <li key={producto.id}>
          <ProductCard producto={producto} />
        </li>
      ))}
    </ul>
  );
}
