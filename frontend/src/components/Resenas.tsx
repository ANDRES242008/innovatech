import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { useRecurso } from '../hooks/useRecurso';
import { api, mensajeDe } from '../lib/api';
import { refrescarCatalogo } from '../lib/catalogo';
import { fecha } from '../lib/formato';
import { useAvisos } from '../store/avisos';
import { useSesion } from '../store/sesion';
import type { Pagina } from '../types';
import { Estrellas } from './Estrellas';
import { MensajeError } from './Estados';
import { Paginador } from './Paginador';
import '../pages/Cuenta.css';
import './Resenas.css';

interface Resena {
  id: number;
  autor: string;
  estrellas: number;
  comentario: string | null;
  creadoEn: string;
}

interface ListaResenas extends Pagina<Resena> {
  promedio: number;
  distribucion: { estrellas: number; total: number }[];
}

interface MiResena {
  resena: { estrellas: number; comentario: string | null } | null;
  puedeOpinar: boolean;
}

// ---------- Formulario ----------

interface PropsFormulario {
  ruta: string;
  inicial: MiResena['resena'];
  onCambio: () => void;
}

function Formulario({ ruta, inicial, onCambio }: PropsFormulario) {
  const mostrar = useAvisos((estado) => estado.mostrar);
  const [estrellas, setEstrellas] = useState(inicial?.estrellas ?? 0);
  const [comentario, setComentario] = useState(inicial?.comentario ?? '');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function ejecutar(accion: () => Promise<unknown>, mensaje: string) {
    setEnviando(true);
    setError(null);
    try {
      await accion();
      mostrar(mensaje);
      onCambio();
    } catch (fallo) {
      setError(mensajeDe(fallo));
    } finally {
      setEnviando(false);
    }
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (estrellas === 0) {
      setError('Elige de 1 a 5 estrellas.');
      return;
    }
    void ejecutar(
      () => api(ruta, { metodo: 'PUT', cuerpo: { estrellas, comentario: comentario.trim() || null } }),
      'Reseña guardada',
    );
  }

  return (
    <form className="resenas-formulario" onSubmit={alEnviar}>
      <h3 className="cuenta-subtitulo">{inicial ? 'Tu reseña' : 'Escribe tu reseña'}</h3>
      {error && (
        <p className="campo-error" role="alert">
          {error}
        </p>
      )}

      {/* Radios reales ocultos: funcionan con teclado y lector de pantalla sin código extra */}
      <fieldset className="resenas-elegir">
        <legend className="sr-only">Estrellas</legend>
        {[1, 2, 3, 4, 5].map((valor) => (
          <label key={valor} className={valor <= estrellas ? 'activa' : undefined}>
            <input
              type="radio"
              name="estrellas"
              className="sr-only"
              checked={estrellas === valor}
              onChange={() => setEstrellas(valor)}
            />
            <span aria-hidden="true">★</span>
            <span className="sr-only">{valor === 1 ? '1 estrella' : `${valor} estrellas`}</span>
          </label>
        ))}
      </fieldset>

      <div className="campo">
        <label htmlFor="resena-comentario">Comentario (opcional)</label>
        <textarea
          id="resena-comentario"
          rows={3}
          maxLength={500}
          value={comentario}
          onChange={(evento) => setComentario(evento.target.value)}
        />
      </div>

      <div className="cuenta-acciones">
        <button type="submit" className="boton boton-primario" disabled={enviando}>
          {inicial ? 'Actualizar' : 'Publicar'}
        </button>
        {inicial && (
          <button
            type="button"
            className="boton-texto"
            disabled={enviando}
            onClick={() => ejecutar(() => api(ruta, { metodo: 'DELETE' }), 'Reseña eliminada')}
          >
            Eliminar
          </button>
        )}
      </div>
    </form>
  );
}

// ---------- Sección ----------

export function Resenas({ productoId }: { productoId: number }) {
  const usuario = useSesion((estado) => estado.usuario);
  const mostrar = useAvisos((estado) => estado.mostrar);
  const { pathname } = useLocation();
  const [pagina, setPagina] = useState(1);

  const base = `/productos/${productoId}/resenas`;
  const lista = useRecurso<ListaResenas>(`${base}?pagina=${pagina}`);
  const mia = useRecurso<MiResena>(usuario ? `${base}/mia` : null);

  function alCambiar() {
    setPagina(1);
    lista.recargar();
    mia.recargar();
    void refrescarCatalogo(); // las tarjetas también muestran las estrellas
  }

  async function moderar(id: number) {
    try {
      await api(`/admin/resenas/${id}`, { metodo: 'DELETE' });
      mostrar('Reseña eliminada');
      alCambiar();
    } catch (fallo) {
      mostrar(mensajeDe(fallo));
    }
  }

  const resumen = lista.datos;

  return (
    <section id="resenas" className="resenas" aria-labelledby="resenas-titulo">
      <h2 id="resenas-titulo" className="subtitulo">
        Reseñas
      </h2>

      {lista.error && <MensajeError mensaje={lista.error} onReintentar={lista.recargar} />}
      {resumen?.total === 0 && <p className="pequeno">Todavía no hay reseñas de este producto.</p>}

      {resumen && resumen.total > 0 && (
        <>
          <div className="resenas-resumen">
            <div>
              <p className="resenas-promedio">{resumen.promedio.toFixed(1)}</p>
              <Estrellas promedio={resumen.promedio} total={resumen.total} />
            </div>
            <ul>
              {resumen.distribucion.map((d) => (
                <li key={d.estrellas}>
                  <span>
                    {d.estrellas} <span aria-hidden="true">★</span>
                    <span className="sr-only">estrellas</span>
                  </span>
                  <span className="resenas-barra" aria-hidden="true">
                    <span style={{ width: `${(d.total / resumen.total) * 100}%` }} />
                  </span>
                  <span>{d.total}</span>
                </li>
              ))}
            </ul>
          </div>

          <ul className="resenas-lista">
            {resumen.datos.map((resena) => (
              <li key={resena.id}>
                <div className="resenas-autor">
                  <strong>{resena.autor}</strong>
                  <Estrellas promedio={resena.estrellas} />
                  <span className="pequeno">Compra verificada · {fecha(resena.creadoEn)}</span>
                </div>
                {/* React escapa el texto: un <script> escrito aquí se ve como texto, no se ejecuta */}
                {resena.comentario && <p>{resena.comentario}</p>}
                {usuario?.rol === 'ADMIN' && (
                  <button type="button" className="boton-texto cuenta-eliminar" onClick={() => moderar(resena.id)}>
                    Eliminar (admin)
                  </button>
                )}
              </li>
            ))}
          </ul>
          <Paginador pagina={resumen.pagina} paginas={resumen.paginas} onCambiar={setPagina} />
        </>
      )}

      {!usuario && (
        <p className="pequeno">
          ¿Compraste este producto?{' '}
          <Link to="/iniciar-sesion" state={{ desde: pathname }}>
            Inicia sesión
          </Link>{' '}
          para opinar.
        </p>
      )}
      {mia.datos?.puedeOpinar && (
        // key: al guardar o borrar, el formulario se reinicia con los datos nuevos
        <Formulario
          key={JSON.stringify(mia.datos.resena)}
          ruta={`${base}/mia`}
          inicial={mia.datos.resena}
          onCambio={alCambiar}
        />
      )}
      {mia.datos && !mia.datos.puedeOpinar && (
        <p className="pequeno">Podrás opinar cuando compres este producto.</p>
      )}
    </section>
  );
}
