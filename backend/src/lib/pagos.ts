import Stripe from 'stripe';
import { config } from '../config';
import type { ItemPedido, Pedido } from '../generated/prisma/client';
import { aCentavos } from './dinero';

export type PedidoConItems = Pedido & { items: ItemPedido[] };

function crearCliente(clave: string): Stripe {
  if (!config.STRIPE_API_URL) return new Stripe(clave);
  const { protocol, hostname, port } = new URL(config.STRIPE_API_URL);
  return new Stripe(clave, {
    protocol: protocol === 'http:' ? 'http' : 'https',
    host: hostname,
    port: port || undefined,
  });
}

/** null = sin Stripe configurado: la tienda usa el pago simulado. */
export const stripe = config.STRIPE_SECRET_KEY ? crearCliente(config.STRIPE_SECRET_KEY) : null;

export const PROVEEDOR_ACTIVO = stripe ? 'STRIPE' : 'SIMULADO';

function exigirStripe(): Stripe {
  if (!stripe) throw new Error('El pedido usa Stripe, pero falta STRIPE_SECRET_KEY.');
  return stripe;
}

const idDe = (valor: string | { id: string } | null) => (typeof valor === 'string' ? valor : (valor?.id ?? null));

/** Prepara el cobro y devuelve la dirección donde el cliente paga. */
export async function iniciarPago(pedido: PedidoConItems): Promise<{ sesionId: string | null; url: string }> {
  if (pedido.proveedor === 'SIMULADO') return { sesionId: null, url: `/pago-simulado/${pedido.id}` };

  const linea = (nombre: string, centavos: number, cantidad: number) => ({
    quantity: cantidad,
    price_data: { currency: 'usd', unit_amount: centavos, product_data: { name: nombre } },
  });

  const paginaPedido = `${config.ORIGEN_FRONTEND}/pedidos/${pedido.id}`;
  const envio = aCentavos(pedido.envio);

  const sesion = await exigirStripe().checkout.sessions.create(
    {
      mode: 'payment',
      locale: 'es-419',
      allowed_payment_method_types: ['card'],
      // Los precios salen de nuestra base de datos, nunca del navegador
      line_items: [
        ...pedido.items.map((it) => linea(it.nombre, aCentavos(it.precioUnitario), it.cantidad)),
        ...(envio > 0 ? [linea(`Envío a ${pedido.departamento}`, envio, 1)] : []),
      ],
      client_reference_id: String(pedido.id),
      metadata: { pedidoId: String(pedido.id) },
      expires_at: Math.floor(pedido.expiraEn.getTime() / 1000),
      success_url: `${paginaPedido}?pago=listo`,
      cancel_url: `${paginaPedido}?pago=cancelado`,
    },
    // Si la petición se repite, Stripe devuelve la misma sesión en vez de crear otra
    { idempotencyKey: `pedido-${pedido.id}-${pedido.claveIdempotencia}` },
  );

  if (!sesion.url) throw new Error('Stripe no devolvió la página de pago.');
  return { sesionId: sesion.id, url: sesion.url };
}

export type ResultadoPago = { estado: 'pagado'; pagoId: string | null } | { estado: 'abierto' | 'cerrado' };

function interpretar(sesion: Stripe.Checkout.Session, pedido: Pedido): ResultadoPago {
  if (sesion.payment_status === 'paid') {
    // No debería pasar nunca; si pasa, no se entrega un pedido con otro monto
    if (sesion.amount_total !== aCentavos(pedido.total) || sesion.currency !== 'usd') {
      throw new Error(`Pedido ${pedido.id}: el monto pagado no coincide con el total.`);
    }
    return { estado: 'pagado', pagoId: idDe(sesion.payment_intent) };
  }
  return { estado: sesion.status === 'expired' ? 'cerrado' : 'abierto' };
}

/** Pregunta a Stripe cómo va el pago. */
export async function consultarPago(pedido: Pedido): Promise<ResultadoPago> {
  if (pedido.proveedor === 'SIMULADO' || !pedido.sesionPagoId) return { estado: 'abierto' };
  return interpretar(await exigirStripe().checkout.sessions.retrieve(pedido.sesionPagoId), pedido);
}

/**
 * Cierra la página de pago para que nadie pague un pedido que se va a cancelar.
 * Si el cliente pagó justo antes, devuelve 'pagado' y el pedido NO debe cancelarse.
 */
export async function cerrarPago(pedido: Pedido): Promise<ResultadoPago> {
  const actual = await consultarPago(pedido);
  if (actual.estado !== 'abierto') return actual;
  if (pedido.proveedor === 'SIMULADO' || !pedido.sesionPagoId) return { estado: 'cerrado' };

  try {
    await exigirStripe().checkout.sessions.expire(pedido.sesionPagoId);
    return { estado: 'cerrado' };
  } catch (error) {
    // Entre la consulta y el cierre el cliente pudo pagar: se vuelve a preguntar
    const final = await consultarPago(pedido);
    if (final.estado === 'abierto') throw error;
    return final;
  }
}

/** Devuelve el dinero. Repetir la llamada no reembolsa dos veces (idempotencyKey). */
export async function reembolsar(pedido: Pedido, pagoId = pedido.pagoId): Promise<void> {
  if (pedido.proveedor === 'SIMULADO') return;
  if (!pagoId) throw new Error(`Pedido ${pedido.id}: falta el id del pago para reembolsar.`);
  await exigirStripe().refunds.create(
    { payment_intent: pagoId },
    { idempotencyKey: `reembolso-${pedido.id}-${pagoId}` },
  );
}
