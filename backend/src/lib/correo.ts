import { config } from '../config';
import { aCentavos, aDolares, ivaIncluido } from './dinero';
import type { PedidoConItems } from './pagos';
import { numeroDePedido } from './serializar';

const dinero = (valor: number) => `$${valor.toFixed(2)}`;

/** Evita que un nombre con < o & rompa (o inyecte) el HTML del correo. */
function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function plantilla(pedido: PedidoConItems): string {
  const filas = pedido.items
    .map(
      (it) =>
        `<tr><td style="padding:6px 0">${it.cantidad} × ${escapar(it.nombre)}</td>` +
        `<td style="padding:6px 0;text-align:right">${dinero(Number(it.precioUnitario) * it.cantidad)}</td></tr>`,
    )
    .join('');

  return `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1a1a1a">
  <h1 style="font-size:22px">¡Gracias, ${escapar(pedido.nombre)}!</h1>
  <p>Recibimos el pago del pedido <strong>${numeroDePedido(pedido.id)}</strong>.</p>
  <table style="width:100%;border-collapse:collapse">
    ${filas}
    <tr><td style="padding:6px 0">Envío</td><td style="text-align:right">${dinero(Number(pedido.envio))}</td></tr>
    <tr style="border-top:1px solid #dde2ea"><td style="padding:10px 0"><strong>Total</strong></td>
    <td style="text-align:right"><strong>${dinero(Number(pedido.total))}</strong></td></tr>
  </table>
  <p style="font-size:13px;color:#5b6472">Incluye ${dinero(aDolares(ivaIncluido(aCentavos(pedido.total))))} de IVA (13%).</p>
  <p>Entrega: ${escapar(pedido.direccion)}, ${escapar(pedido.departamento)}.</p>
  <p><a href="${config.ORIGEN_FRONTEND}/pedidos/${pedido.id}">Ver el pedido</a></p>
  <p style="font-size:13px;color:#5b6472">Proyecto demostrativo: no hubo cargo real ni se enviará ningún producto.</p>
</div>`;
}

/**
 * Correo de confirmación con Resend. Nunca lanza errores: si el correo falla,
 * el pedido sigue pagado. Sin RESEND_API_KEY solo lo anota en la consola.
 */
export async function enviarConfirmacion(correo: string, pedido: PedidoConItems): Promise<void> {
  const numero = numeroDePedido(pedido.id);
  // Las cuentas de demostración usan el dominio reservado .test: no existe
  if (!config.RESEND_API_KEY || correo.endsWith('.test')) {
    console.log(`Correo omitido (${numero})`);
    return;
  }

  try {
    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `confirmacion-${pedido.id}-${pedido.claveIdempotencia}`,
      },
      body: JSON.stringify({
        from: config.CORREO_REMITENTE,
        to: [correo],
        subject: `Pedido ${numero} confirmado`,
        html: plantilla(pedido),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!respuesta.ok) console.error(`Resend respondió ${respuesta.status} (${numero})`);
  } catch (error) {
    console.error(`No se pudo enviar el correo (${numero}):`, error);
  }
}
