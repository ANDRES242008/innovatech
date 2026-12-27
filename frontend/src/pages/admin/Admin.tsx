import { NavLink, Outlet } from 'react-router';
import { useSesion } from '../../store/sesion';
import '../Cuenta.css';
import './Admin.css';

const CORREO_ADMIN_DEMO = 'admin-demo@innovatech.test';

/** Marco del panel: menú y, debajo, la página elegida (Outlet). */
export default function Admin() {
  const usuario = useSesion((estado) => estado.usuario);

  return (
    <div className="contenedor admin">
      <nav className="admin-menu" aria-label="Administración">
        <NavLink to="/admin" end>
          Resumen
        </NavLink>
        <NavLink to="/admin/pedidos">Pedidos</NavLink>
        <NavLink to="/admin/productos">Productos</NavLink>
      </nav>
      {usuario?.correo === CORREO_ADMIN_DEMO && (
        <p className="admin-aviso" role="note">
          <strong>Cuenta de demostración, solo lectura.</strong> Puedes ver todo, pero los cambios no se
          guardan. Los datos personales de los clientes están ocultos.
        </p>
      )}
      <Outlet />
    </div>
  );
}
