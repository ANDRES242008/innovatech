import { Navigate, Outlet, useLocation } from 'react-router';
import { useSesion } from '../store/sesion';
import NoEncontrado from '../pages/NoEncontrado';
import { Cargando } from './Estados';

/**
 * Envuelve las páginas que exigen sesión. Sin sesión, lleva a iniciar sesión
 * y recuerda de dónde venía el usuario para regresarlo después.
 *
 * Esto es comodidad, no seguridad: la protección real está en el backend,
 * que responde 401 sin sesión válida y 403 sin el rol necesario.
 */
export function RutaProtegida({ soloAdmin = false }: { soloAdmin?: boolean }) {
  const usuario = useSesion((estado) => estado.usuario);
  const estado = useSesion((estado) => estado.estado);
  const { pathname } = useLocation();

  if (estado === 'cargando') return <Cargando />;
  if (!usuario) return <Navigate to="/iniciar-sesion" state={{ desde: pathname }} replace />;
  if (soloAdmin && usuario.rol !== 'ADMIN') return <NoEncontrado />;
  return <Outlet />;
}
