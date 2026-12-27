import { Link } from 'react-router';
import { Cargando, MensajeError, Vacio } from '../components/Estados';
import { ProductGrid } from '../components/ProductGrid';
import { useCatalogo } from '../hooks/useCatalogo';
import { useTitulo } from '../hooks/useTitulo';
import { useFavoritos } from '../store/favoritos';

export default function Favoritos() {
  useTitulo('Favoritos');
  const ids = useFavoritos((estado) => estado.ids);
  const { catalogo, cargando, error, reintentar } = useCatalogo();

  if (cargando) return <Cargando />;
  if (error || !catalogo) return <MensajeError mensaje={error ?? ''} onReintentar={reintentar} />;

  const productos = catalogo.productos.filter((p) => ids.includes(p.id));

  return (
    <div className="contenedor pagina-simple">
      <h1 className="titulo">Favoritos</h1>
      {productos.length === 0 ? (
        <Vacio titulo="Aún no tienes favoritos">
          <p>Toca el corazón de un producto para guardarlo.</p>
          <Link to="/productos" className="boton boton-primario">
            Ver productos
          </Link>
        </Vacio>
      ) : (
        <ProductGrid productos={productos} />
      )}
    </div>
  );
}
