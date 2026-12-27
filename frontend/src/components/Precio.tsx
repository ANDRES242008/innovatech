import { dinero } from '../lib/formato';

interface Props {
  precio: number;
  precioOriginal: number | null;
  grande?: boolean;
}

export function Precio({ precio, precioOriginal, grande = false }: Props) {
  const hayOferta = precioOriginal !== null && precioOriginal > precio;

  return (
    <p className={grande ? 'precio precio-grande' : 'precio'}>
      <span className="sr-only">Precio: </span>
      <span className="precio-actual">{dinero(precio)}</span>
      {hayOferta && (
        <>
          <span className="sr-only"> Antes: </span>
          <s className="precio-original">{dinero(precioOriginal)}</s>
        </>
      )}
    </p>
  );
}
