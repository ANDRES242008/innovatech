import { useAvisos } from '../store/avisos';
import { useEsFavorito, useFavoritos } from '../store/favoritos';
import { IconoCorazon } from './Iconos';

interface Props {
  id: number;
  nombre: string;
  conTexto?: boolean;
}

export function BotonFavorito({ id, nombre, conTexto = false }: Props) {
  const esFavorito = useEsFavorito(id);
  const alternar = useFavoritos((estado) => estado.alternar);
  const mostrar = useAvisos((estado) => estado.mostrar);

  function alHacerClic() {
    alternar(id);
    mostrar(esFavorito ? 'Quitado de favoritos' : 'Guardado en favoritos');
  }

  return (
    <button
      type="button"
      className={conTexto ? 'boton boton-secundario favorito' : 'favorito favorito-icono'}
      aria-pressed={esFavorito}
      aria-label={conTexto ? undefined : `${esFavorito ? 'Quitar' : 'Guardar'} ${nombre} ${esFavorito ? 'de' : 'en'} favoritos`}
      onClick={alHacerClic}
    >
      <IconoCorazon relleno={esFavorito} />
      {conTexto && <span>{esFavorito ? 'En favoritos' : 'Guardar'}</span>}
    </button>
  );
}
