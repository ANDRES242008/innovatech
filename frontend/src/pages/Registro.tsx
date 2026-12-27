import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { Campo } from '../components/Campo';
import { ErrorApi, mensajeDe } from '../lib/api';
import { useTitulo } from '../hooks/useTitulo';
import { useSesion } from '../store/sesion';
import './Cuenta.css';

export default function Registro() {
  useTitulo('Crear cuenta');
  const usuario = useSesion((estado) => estado.usuario);
  const registrar = useSesion((estado) => estado.registrar);
  const navegar = useNavigate();

  const [datos, setDatos] = useState({ nombre: '', correo: '', password: '' });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/cuenta" replace />;

  const cambiar = (campo: keyof typeof datos, valor: string) =>
    setDatos((actual) => ({ ...actual, [campo]: valor }));

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    setErrores({});
    setEnviando(true);
    try {
      await registrar(datos);
      navegar('/cuenta', { replace: true });
    } catch (fallo) {
      // El servidor valida y devuelve un mensaje por campo
      if (fallo instanceof ErrorApi && Object.keys(fallo.detalles).length > 0) setErrores(fallo.detalles);
      else setError(mensajeDe(fallo));
      setEnviando(false);
    }
  }

  return (
    <div className="contenedor acceso">
      <form className="acceso-tarjeta" onSubmit={alEnviar} noValidate>
        <h1 className="titulo">Crear cuenta</h1>

        {error && (
          <p className="acceso-error" role="alert">
            {error}
          </p>
        )}

        <Campo
          etiqueta="Nombre"
          name="nombre"
          autoComplete="name"
          required
          value={datos.nombre}
          error={errores.nombre}
          onChange={(evento) => cambiar('nombre', evento.target.value)}
        />
        <Campo
          etiqueta="Correo electrónico"
          type="email"
          name="correo"
          autoComplete="email"
          required
          value={datos.correo}
          error={errores.correo}
          onChange={(evento) => cambiar('correo', evento.target.value)}
        />
        <Campo
          etiqueta="Contraseña"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          ayuda="Mínimo 8 caracteres, con al menos una letra y un número."
          value={datos.password}
          error={errores.password}
          onChange={(evento) => cambiar('password', evento.target.value)}
        />

        <button type="submit" className="boton boton-primario" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>

        <p>
          ¿Ya tienes cuenta? <Link to="/iniciar-sesion">Iniciar sesión</Link>
        </p>
        <p className="pequeno">
          Proyecto demostrativo: no uses una contraseña que ocupes en otros sitios.
        </p>
      </form>
    </div>
  );
}
