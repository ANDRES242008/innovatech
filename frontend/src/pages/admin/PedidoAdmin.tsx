import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Cargando, MensajeError } from '../../components/Estados';
import { ContenidoPedido, Insignia } from '../../components/Pedido';
import { useRecurso } from '../../hooks/useRecurso';
import { useTitulo } from '../../hooks/useTitulo';
import { api, mensajeDe } from '../../lib/api';
import { useAvisos } from '../../store/avisos';
import type { EstadoPedido, PedidoAdmin as Pedido } from '../../types';

const ACCION: Partial<Record<EstadoPedido, string>> = {
  ENVIADO: 'Marcar como enviado',
  ENTREGADO: 'Marcar como entregado',
  CANCELADO: 'Cancelar pedido',
};

export default function PedidoAdmin() {
  const { id } = useParams();
  const ruta = `/admin/pedidos/${encodeURIComponent(id ?? '')}`;
  const { datos: pedido, error, recargar, reemplazar } = useRecurso<Pedido>(ruta);
  const mostrar = useAvisos((estado) => estado.mostrar);
  const [ocupado, setOcupado] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  useTitulo(pedido ? `Pedido ${pedido.numero}` : 'Pedido');

  if (error) return <MensajeError mensaje={error} onReintentar={recargar} />;
  if (!pedido) return <Cargando texto="Cargando pedido…" />;

  async function cambiarEstado(estado: EstadoPedido) {
    if (estado === 'CANCELADO') {
      const aviso =
        pedido?.estado === 'PAGADO'
          ? '¿Cancelar el pedido? Se devolverá el dinero y el stock. No se puede deshacer.'
          : '¿Cancelar el pedido? Se devolverá el stock. No se puede deshacer.';
      if (!window.confirm(aviso)) return;
    }
    setOcupado(true);
    setErrorAccion(null);
    try {
      reemplazar(await api<Pedido>(ruta, { metodo: 'PATCH', cuerpo: { estado } }));
      mostrar('Pedido actualizado');
    } catch (fallo) {
      setErrorAccion(mensajeDe(fallo));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="pedido-pagina">
      <p>
        <Link to="/admin/pedidos">← Pedidos</Link>
      </p>
      <div className="pedido-encabezado">
        <h1 className="titulo">{pedido.numero}</h1>
        <Insignia estado={pedido.estado} />
      </div>
      <p className="pequeno">
        {pedido.cliente.nombre} · {pedido.cliente.correo} · Pago{' '}
        {pedido.proveedor === 'STRIPE' ? 'con Stripe (prueba)' : 'simulado'}
      </p>

      <ContenidoPedido pedido={pedido}>
        {errorAccion && (
          <p className="campo-error" role="alert">
            {errorAccion}
          </p>
        )}
        {/* El servidor decide qué cambios son posibles; aquí solo se dibujan los botones */}
        {pedido.siguientes.map((estado) => (
          <button
            key={estado}
            type="button"
            className={`boton ${estado === 'CANCELADO' ? 'boton-secundario' : 'boton-primario'}`}
            disabled={ocupado}
            onClick={() => cambiarEstado(estado)}
          >
            {ACCION[estado]}
          </button>
        ))}
      </ContenidoPedido>
    </div>
  );
}
