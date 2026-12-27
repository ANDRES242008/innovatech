import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { Campo } from '../components/Campo';
import { mensajeDe } from '../lib/api';
import { useTitulo } from '../hooks/useTitulo';
import { useSesion } from '../store/sesion';
import './Cuenta.css';

/** Solo se aceptan rutas internas como destino tras iniciar sesión. */
function destinoSeguro(estado: unknown): string {
  const desde = (estado as { desde?: unknown } | null)?.desde;
  return typeof desde === 'string' && desde.startsWith('/') && !desde.startsWith('//') ? desde : '/cuenta';
}

export default function IniciarSesion() {
  useTitulo('Iniciar sesión');
  const usuario = useSesion((estado) => estado.usuario);
  const entrar = useSesion((estado) => estado.entrar);
  const navegar = useNavigate();
  const destino = destinoSeguro(useLocation().state);

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destino} replace />;

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await entrar(correo, password);
      navegar(destino, { replace: true });
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setEnviando(false);
    }
  }

  return (
    <div className="contenedor acceso">
      <form className="acceso-tarjeta" onSubmit={alEnviar} noValidate>
        <h1 className="titulo">Iniciar sesión</h1>

        {error && (
          <p className="acceso-error" role="alert">
            {error}
          </p>
        )}

        <Campo
          etiqueta="Correo electrónico"
          type="email"
          name="correo"
          autoComplete="email"
          required
          value={correo}
          onChange={(evento) => setCorreo(evento.target.value)}
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(evento) => setPassword(evento.target.value)}
        />

        <button type="submit" className="boton boton-primario" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>

        <p>
          ¿No tienes cuenta? <Link to="/registro">Crear cuenta</Link>
        </p>
        <p className="pequeno acceso-demo">
          Cuenta de demostración: <strong>demo@innovatech.test</strong>. Panel de administración (solo
          lectura): <strong>admin-demo@innovatech.test</strong>. Contraseña de ambas: <strong>Demo1234</strong>
        </p>
      </form>
    </div>
  );
}
