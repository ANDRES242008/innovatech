import { Link, NavLink } from 'react-router';
import { useCatalogo } from '../hooks/useCatalogo';
import { useUnidadesCarrito } from '../store/carrito';
import { useFavoritos } from '../store/favoritos';
import { useSesion } from '../store/sesion';
import { Buscador } from './Buscador';
import { IconoCarrito, IconoCorazon, IconoPanel, IconoUsuario } from './Iconos';
import './Header.css';

export function Header() {
  const { catalogo } = useCatalogo();
  const unidades = useUnidadesCarrito();
  const totalFavoritos = useFavoritos((estado) => estado.ids.length);
  const usuario = useSesion((estado) => estado.usuario);

  return (
    <header className="header">
      <div className="header-barra contenedor">
        <Link to="/" className="header-logo" aria-label="INNOVATECH, ir al inicio">
          <img src="/favicon.png" alt="" width="36" height="36" />
          <span>INNOVATECH</span>
        </Link>

        <Buscador />

        <nav className="header-acciones" aria-label="Tu cuenta">
          <Link
            to={usuario ? '/cuenta' : '/iniciar-sesion'}
            className="header-accion header-cuenta"
            aria-label={usuario ? `Mi cuenta: ${usuario.nombre}` : 'Iniciar sesión'}
          >
            <IconoUsuario />
            <span className="header-cuenta-texto">{usuario ? usuario.nombre.split(' ')[0] : 'Entrar'}</span>
          </Link>
          {usuario?.rol === 'ADMIN' && (
            <Link to="/admin" className="header-accion" aria-label="Panel de administración">
              <IconoPanel />
            </Link>
          )}
          <Link to="/favoritos" className="header-accion" aria-label={`Favoritos: ${totalFavoritos}`}>
            <IconoCorazon />
            {totalFavoritos > 0 && <span className="header-contador">{totalFavoritos}</span>}
          </Link>
          <Link to="/carrito" className="header-accion" aria-label={`Carrito: ${unidades} productos`}>
            <IconoCarrito />
            {unidades > 0 && <span className="header-contador">{unidades}</span>}
          </Link>
        </nav>
      </div>

      <nav className="header-categorias" aria-label="Categorías">
        <ul className="contenedor">
          <li>
            <NavLink to="/productos" end>
              Todo
            </NavLink>
          </li>
          {catalogo?.categorias.map((categoria) => (
            <li key={categoria.id}>
              <NavLink to={`/categoria/${categoria.id}`}>{categoria.nombre}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
