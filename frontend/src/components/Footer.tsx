import { Link } from 'react-router';
import './Footer.css';

export function Footer() {
  const anio = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-contenido contenedor">
        <div>
          <p className="footer-marca">INNOVATECH</p>
          <p>Tecnología al alcance de todos.</p>
        </div>
        <nav aria-label="Enlaces del pie de página">
          <ul>
            <li>
              <Link to="/productos">Todos los productos</Link>
            </li>
            <li>
              <Link to="/productos?ofertas=1">Ofertas</Link>
            </li>
            <li>
              <Link to="/favoritos">Favoritos</Link>
            </li>
            <li>
              <Link to="/carrito">Carrito</Link>
            </li>
            <li>
              <Link to="/cuenta">Mi cuenta</Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className="footer-aviso">
        © {anio} INNOVATECH · Proyecto demostrativo. No se procesan ventas reales. Las marcas e
        imágenes pertenecen a sus dueños.
      </p>
    </footer>
  );
}
