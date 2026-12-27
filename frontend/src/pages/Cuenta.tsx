import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Campo } from '../components/Campo';
import { Cargando, MensajeError } from '../components/Estados';
import { useTitulo } from '../hooks/useTitulo';
import { ErrorApi, api, mensajeDe } from '../lib/api';
import { DEPARTAMENTOS } from '../lib/checkout';
import { useAvisos } from '../store/avisos';
import { useSesion } from '../store/sesion';
import type { Direccion, Usuario } from '../types';
import './Cuenta.css';

type Errores = Record<string, string>;

/** Convierte cualquier error en { mensaje general, errores por campo }. */
function leerError(fallo: unknown): { general: string | null; campos: Errores } {
  if (fallo instanceof ErrorApi && Object.keys(fallo.detalles).length > 0) {
    return { general: null, campos: fallo.detalles };
  }
  return { general: mensajeDe(fallo), campos: {} };
}

// ---------- Datos personales ----------

function DatosPersonales({ usuario }: { usuario: Usuario }) {
  const actualizar = useSesion((estado) => estado.actualizar);
  const mostrar = useAvisos((estado) => estado.mostrar);
  const [nombre, setNombre] = useState(usuario.nombre);
  const [telefono, setTelefono] = useState(usuario.telefono ?? '');
  const [errores, setErrores] = useState<Errores>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    try {
      const nuevo = await api<Usuario>('/perfil', {
        metodo: 'PATCH',
        cuerpo: { nombre, telefono: telefono.trim() || null },
      });
      actualizar(nuevo);
      setErrores({});
      setGeneral(null);
      mostrar('Datos guardados');
    } catch (fallo) {
      const error = leerError(fallo);
      setErrores(error.campos);
      setGeneral(error.general);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="cuenta-seccion" aria-labelledby="datos-titulo">
      <h2 id="datos-titulo" className="subtitulo">
        Datos personales
      </h2>
      <form onSubmit={alEnviar} noValidate>
        {general && (
          <p className="acceso-error" role="alert">
            {general}
          </p>
        )}
        <Campo etiqueta="Correo electrónico" type="email" value={usuario.correo} readOnly />
        <Campo
          etiqueta="Nombre"
          autoComplete="name"
          value={nombre}
          error={errores.nombre}
          onChange={(evento) => setNombre(evento.target.value)}
        />
        <Campo
          etiqueta="Teléfono (opcional)"
          type="tel"
          autoComplete="tel"
          placeholder="7123-4567"
          value={telefono}
          error={errores.telefono}
          onChange={(evento) => setTelefono(evento.target.value)}
        />
        <button type="submit" className="boton boton-primario" disabled={enviando}>
          Guardar
        </button>
      </form>
    </section>
  );
}

// ---------- Contraseña ----------

function CambiarPassword() {
  const mostrar = useAvisos((estado) => estado.mostrar);
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    try {
      await api('/perfil/password', { metodo: 'PUT', cuerpo: { actual, nueva } });
      setActual('');
      setNueva('');
      setErrores({});
      setGeneral(null);
      mostrar('Contraseña actualizada');
    } catch (fallo) {
      const error = leerError(fallo);
      setErrores(error.campos);
      setGeneral(error.general);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="cuenta-seccion" aria-labelledby="password-titulo">
      <h2 id="password-titulo" className="subtitulo">
        Contraseña
      </h2>
      <form onSubmit={alEnviar} noValidate>
        {general && (
          <p className="acceso-error" role="alert">
            {general}
          </p>
        )}
        <Campo
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
          value={actual}
          error={errores.actual}
          onChange={(evento) => setActual(evento.target.value)}
        />
        <Campo
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          ayuda="Mínimo 8 caracteres, con al menos una letra y un número."
          value={nueva}
          error={errores.nueva}
          onChange={(evento) => setNueva(evento.target.value)}
        />
        <button type="submit" className="boton boton-secundario" disabled={enviando}>
          Cambiar contraseña
        </button>
      </form>
    </section>
  );
}

// ---------- Direcciones ----------

const DIRECCION_VACIA = { etiqueta: 'Casa', departamento: '', direccion: '', referencias: '' };

function Direcciones() {
  const mostrar = useAvisos((estado) => estado.mostrar);
  const [direcciones, setDirecciones] = useState<Direccion[] | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [nueva, setNueva] = useState(DIRECCION_VACIA);
  const [errores, setErrores] = useState<Errores>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    api<Direccion[]>('/perfil/direcciones')
      .then((datos) => {
        if (!cancelado) setDirecciones(datos);
      })
      .catch((fallo: unknown) => {
        if (!cancelado) setErrorCarga(mensajeDe(fallo));
      });
    return () => {
      cancelado = true;
    };
  }, [intento]);

  /** Después de cada cambio se vuelve a pedir la lista: el servidor decide cuál es la predeterminada. */
  async function recargar() {
    setDirecciones(await api<Direccion[]>('/perfil/direcciones'));
  }

  async function ejecutar(accion: () => Promise<unknown>, mensaje: string) {
    try {
      await accion();
      await recargar();
      setGeneral(null);
      mostrar(mensaje);
    } catch (fallo) {
      setGeneral(mensajeDe(fallo));
    }
  }

  async function agregar(evento: FormEvent) {
    evento.preventDefault();
    try {
      await api('/perfil/direcciones', {
        metodo: 'POST',
        cuerpo: { ...nueva, referencias: nueva.referencias.trim() || null },
      });
      await recargar();
      setNueva(DIRECCION_VACIA);
      setErrores({});
      setGeneral(null);
      mostrar('Dirección guardada');
    } catch (fallo) {
      const error = leerError(fallo);
      setErrores(error.campos);
      setGeneral(error.general);
    }
  }

  const hacerPredeterminada = (direccion: Direccion) =>
    ejecutar(
      () =>
        api(`/perfil/direcciones/${direccion.id}`, {
          metodo: 'PUT',
          cuerpo: { ...direccion, id: undefined, predeterminada: true },
        }),
      'Dirección predeterminada actualizada',
    );

  const eliminar = (direccion: Direccion) =>
    ejecutar(() => api(`/perfil/direcciones/${direccion.id}`, { metodo: 'DELETE' }), 'Dirección eliminada');

  return (
    <section className="cuenta-seccion" aria-labelledby="direcciones-titulo">
      <h2 id="direcciones-titulo" className="subtitulo">
        Direcciones
      </h2>

      {errorCarga && (
        <MensajeError
          mensaje={errorCarga}
          onReintentar={() => {
            setErrorCarga(null);
            setIntento((n) => n + 1);
          }}
        />
      )}
      {!direcciones && !errorCarga && <Cargando texto="Cargando direcciones…" />}

      {direcciones && (
        <>
          {direcciones.length === 0 ? (
            <p className="pequeno">Aún no has guardado direcciones.</p>
          ) : (
            <ul className="cuenta-direcciones">
              {direcciones.map((direccion) => (
                <li key={direccion.id}>
                  <div>
                    <p>
                      <strong>{direccion.etiqueta}</strong>
                      {direccion.predeterminada && <span className="cuenta-etiqueta">Predeterminada</span>}
                    </p>
                    <p>
                      {direccion.direccion}, {direccion.departamento}
                    </p>
                    {direccion.referencias && <p className="pequeno">{direccion.referencias}</p>}
                  </div>
                  <div className="cuenta-acciones">
                    {!direccion.predeterminada && (
                      <button type="button" className="boton-texto" onClick={() => hacerPredeterminada(direccion)}>
                        Usar como predeterminada
                      </button>
                    )}
                    <button
                      type="button"
                      className="boton-texto cuenta-eliminar"
                      onClick={() => eliminar(direccion)}
                      aria-label={`Eliminar dirección ${direccion.etiqueta}`}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={agregar} noValidate>
            <h3 className="cuenta-subtitulo">Agregar dirección</h3>
            {general && (
              <p className="acceso-error" role="alert">
                {general}
              </p>
            )}
            <Campo
              etiqueta="Nombre de la dirección"
              placeholder="Casa, Trabajo…"
              value={nueva.etiqueta}
              error={errores.etiqueta}
              onChange={(evento) => setNueva({ ...nueva, etiqueta: evento.target.value })}
            />
            <div className="campo">
              <label htmlFor="direccion-departamento">Departamento</label>
              <select
                id="direccion-departamento"
                value={nueva.departamento}
                aria-invalid={errores.departamento ? true : undefined}
                aria-describedby={errores.departamento ? 'direccion-departamento-error' : undefined}
                onChange={(evento) => setNueva({ ...nueva, departamento: evento.target.value })}
              >
                <option value="">Selecciona…</option>
                {DEPARTAMENTOS.map((departamento) => (
                  <option key={departamento}>{departamento}</option>
                ))}
              </select>
              {errores.departamento && (
                <p id="direccion-departamento-error" className="campo-error">
                  {errores.departamento}
                </p>
              )}
            </div>
            <Campo
              etiqueta="Dirección"
              autoComplete="street-address"
              value={nueva.direccion}
              error={errores.direccion}
              onChange={(evento) => setNueva({ ...nueva, direccion: evento.target.value })}
            />
            <Campo
              etiqueta="Referencias (opcional)"
              value={nueva.referencias}
              error={errores.referencias}
              onChange={(evento) => setNueva({ ...nueva, referencias: evento.target.value })}
            />
            <button type="submit" className="boton boton-secundario">
              Guardar dirección
            </button>
          </form>
        </>
      )}
    </section>
  );
}

// ---------- Página ----------

export default function Cuenta() {
  useTitulo('Mi cuenta');
  const usuario = useSesion((estado) => estado.usuario);
  const salir = useSesion((estado) => estado.salir);
  const navegar = useNavigate();

  // RutaProtegida garantiza que hay usuario; esta línea solo cubre el instante del cierre de sesión
  if (!usuario) return null;

  async function cerrarSesion() {
    await salir();
    navegar('/', { replace: true });
  }

  return (
    <div className="contenedor cuenta">
      <div className="cuenta-encabezado">
        <div>
          <h1 className="titulo">Mi cuenta</h1>
          <p className="pequeno">Hola, {usuario.nombre}</p>
        </div>
        <div className="cuenta-acciones">
          <Link to="/pedidos" className="boton boton-primario">
            Mis pedidos
          </Link>
          <button type="button" className="boton boton-secundario" onClick={cerrarSesion}>
            Cerrar sesión
          </button>
        </div>
      </div>

      <DatosPersonales usuario={usuario} />
      <CambiarPassword />
      <Direcciones />
    </div>
  );
}
