import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { Cargando, MensajeError } from '../components/Estados';
import { ContenidoPedido, Insignia, PasosCompra } from '../components/Pedido';
import { useRecurso } from '../hooks/useRecurso';
import { useTitulo } from '../hooks/useTitulo';
import { api, mensajeDe } from '../lib/api';
import { refrescarCatalogo } from '../lib/catalogo';
import { fecha } from '../lib/formato';
import { irAPagar } from '../lib/pago';
import { recargarCarrito } from '../store/sesion';
import type { Pedido } from '../types';

const INTENTOS = 6;
const ESPERA_MS = 2000;

export default function PedidoDetalle() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const pago = parametros.get('pago'); // 'listo' | 'cancelado' al volver de la página de pago
  const navegar = useNavigate();

  const { datos: pedido, error, recargar, reemplazar } = useRecurso<Pedido>(`/pedidos/${encodeURIComponent(id ?? '')}`);
  const [verificando, setVerificando] = useState(pago === 'listo');
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  useTitulo(pedido ? `Pedido ${pedido.numero}` : 'Pedido');

  // "pago=listo" en la dirección no prueba nada: cualquiera puede escribirlo.
  // Se le pregunta al servidor, que a su vez le pregunta a Stripe.
  useEffect(() => {
    if (pago !== 'listo') return;
    let cancelado = false;

    async function verificar() {
      for (let i = 0; i < INTENTOS && !cancelado; i++) {
        try {
          const actual = await api<Pedido>(`/pedidos/${encodeURIComponent(id ?? '')}/verificar`, { metodo: 'POST' });
          if (cancelado) return;
          reemplazar(actual);
          if (actual.estado !== 'PENDIENTE') break;
        } catch {
          // el servidor puede estar despertando: se intenta otra vez
        }
        await new Promise((resolver) => setTimeout(resolver, ESPERA_MS));
      }
      if (cancelado) return;
      setVerificando(false);
      void recargarCarrito();
      void refrescarCatalogo();
    }

    void verificar();
    return () => {
      cancelado = true;
    };
  }, [id, pago, reemplazar]);

  if (error && !verificando) return <MensajeError mensaje={error} onReintentar={recargar} />;
  if (!pedido) return <Cargando texto="Cargando pedido…" />;

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setErrorAccion(null);
    try {
      await accion();
    } catch (fallo) {
      setErrorAccion(mensajeDe(fallo));
      recargar(); // quizá el pedido cambió en otra pestaña
    } finally {
      setOcupado(false);
    }
  }

  const pagar = () =>
    ejecutar(async () => {
      const { urlPago } = await api<{ urlPago: string }>(`/pedidos/${pedido.id}/pagar`, { metodo: 'POST' });
      await irAPagar(urlPago, navegar);
    });

  const cancelar = () =>
    ejecutar(async () => {
      reemplazar(await api<Pedido>(`/pedidos/${pedido.id}/cancelar`, { metodo: 'POST' }));
      void refrescarCatalogo();
    });

  const pendiente = pedido.estado === 'PENDIENTE';

  return (
    <div className="contenedor pedido-pagina">
      {pago && <PasosCompra actual={pendiente ? 3 : 4} />}
      <div className="pedido-encabezado">
        <h1 className="titulo">Pedido {pedido.numero}</h1>
        <Insignia estado={pedido.estado} />
      </div>

      <div aria-live="polite">
        {pendiente && verificando && (
          <p className="pedido-mensaje" role="status">
            Confirmando tu pago…
          </p>
        )}
        {pago === 'listo' && pedido.estado === 'PAGADO' && (
          <div className="pedido-mensaje pedido-mensaje-exito">
            <strong>¡Gracias por tu compra!</strong>
            <p>Pago confirmado. Esto es una demostración: no hubo cargo real ni se enviará ningún producto.</p>
          </div>
        )}
      </div>

      {pendiente && !verificando && (
        <div className="pedido-mensaje">
          <strong>{pago === 'cancelado' ? 'No se completó el pago.' : 'Este pedido está sin pagar.'}</strong>
          {pedido.fechas.expira && (
            <p>
              Apartamos tus productos por tiempo limitado. Si no pagas, el pedido se cancela el{' '}
              {fecha(pedido.fechas.expira)}
            </p>
          )}
          {errorAccion && (
            <p className="campo-error" role="alert">
              {errorAccion}
            </p>
          )}
          <div className="cuenta-acciones">
            <button type="button" className="boton boton-primario" disabled={ocupado} onClick={pagar}>
              Pagar ahora
            </button>
            <button type="button" className="boton boton-secundario" disabled={ocupado} onClick={cancelar}>
              Cancelar pedido
            </button>
          </div>
        </div>
      )}

      <ContenidoPedido pedido={pedido} />
      <p>
        <Link to="/pedidos">Ver todos mis pedidos</Link>
      </p>
    </div>
  );
}
