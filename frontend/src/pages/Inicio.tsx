import { useMemo } from 'react';
import { Link } from 'react-router';
import { Cargando, MensajeError } from '../components/Estados';
import { ProductGrid } from '../components/ProductGrid';
import { useCatalogo } from '../hooks/useCatalogo';
import { useTitulo } from '../hooks/useTitulo';
import { ordenar } from '../lib/filtros';
import { esOferta } from '../lib/formato';
import './Inicio.css';

const DESTACADOS = 8;

export default function Inicio() {
  useTitulo('');
  const { catalogo, cargando, error, reintentar } = useCatalogo();

  const mejoresOfertas = useMemo(() => {
    if (!catalogo) return [];
    return ordenar(catalogo.productos.filter(esOferta), 'descuento').slice(0, DESTACADOS);
  }, [catalogo]);

  return (
    <div className="contenedor inicio">
      <section className="hero" aria-labelledby="hero-titulo">
        <div>
          <p className="hero-etiqueta">Ofertas de temporada</p>
          <h1 id="hero-titulo">Tecnología al mejor precio</h1>
          <p className="hero-texto">Celulares, laptops, audio y gaming. Hasta 12 meses sin intereses.</p>
          <Link to="/productos?ofertas=1&orden=descuento" className="boton boton-claro">
            Ver ofertas
          </Link>
        </div>
      </section>

      {cargando && <Cargando texto="Cargando productos…" />}
      {error && <MensajeError mensaje={error} onReintentar={reintentar} />}

      {catalogo && (
        <>
          <section aria-labelledby="categorias-titulo">
            <h2 id="categorias-titulo" className="titulo">
              Categorías
            </h2>
            <ul className="inicio-categorias">
              {catalogo.categorias.map((categoria) => (
                <li key={categoria.id}>
                  <Link to={`/categoria/${categoria.id}`}>
                    <span>{categoria.nombre}</span>
                    <span className="pequeno">{categoria.total} productos</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="ofertas-titulo">
            <div className="inicio-encabezado">
              <h2 id="ofertas-titulo" className="titulo">
                Mejores ofertas
              </h2>
              <Link to="/productos?ofertas=1&orden=descuento">Ver todas</Link>
            </div>
            <ProductGrid productos={mejoresOfertas} />
          </section>
        </>
      )}
    </div>
  );
}
