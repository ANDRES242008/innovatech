import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Cargando, MensajeError } from '../components/Estados';
import { PasosCompra } from '../components/Pedido';
import { useRecurso } from '../hooks/useRecurso';
import { useTitulo } from '../hooks/useTitulo';
import { api, mensajeDe } from '../lib/api';
import { dinero } from '../lib/formato';
import type { Pedido } from '../types';
import './Checkout.css';

/**
 * Sustituye a la página de Stripe cuando no hay una clave configurada.
 * A propósito no pide número de tarjeta: nadie debe escribir uno real aquí.
 */
export default function PagoSimulado() {
  useTitulo('Pago simulado');
  const { id } = useParams();
  const ruta = `/pedidos/${encodeURIComponent(id ?? '')}`;
  const { datos: pedido, error, recargar } = useRecurso<Pedido>(ruta);
  const navegar = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [errorPago, setErrorPago] = useState<string | null>(null);

  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;
  if (!pedido) return <Cargando texto="Preparando el pago…" />;
  if (pedido.estado !== 'PENDIENTE' || pedido.proveedor !== 'SIMULADO') {
    return <Navigate to={`/pedidos/${pedido.id}`} replace />;
  }

  async function pagar() {
    setEnviando(true);
    setErrorPago(null);
    try {
      await api(`${ruta}/pago-simulado`, { metodo: 'POST' });
      navegar(`${ruta}?pago=listo`, { replace: true });
    } catch (fallo) {
      setErrorPago(mensajeDe(fallo));
      setEnviando(false);
    }
  }

  return (
    <div className="contenedor">
      <PasosCompra actual={3} />
      <div className="pago">
        <h1 className="titulo">Pago simulado</h1>
        <p>Pedido {pedido.numero}</p>
        <p className="pago-monto">{dinero(pedido.total)}</p>
        <p className="checkout-aviso">
          <strong>Demostración.</strong> No se pide tarjeta ni se hace ningún cargo.
        </p>
        {errorPago && (
          <p className="campo-error" role="alert">
            {errorPago}
          </p>
        )}
        <button type="button" className="boton boton-primario" disabled={enviando} onClick={pagar}>
          {enviando ? 'Procesando…' : 'Aprobar pago'}
        </button>
        <button
          type="button"
          className="boton boton-secundario"
          disabled={enviando}
          onClick={() => navegar(`${ruta}?pago=cancelado`, { replace: true })}
        >
          Volver sin pagar
        </button>
      </div>
    </div>
  );
}
