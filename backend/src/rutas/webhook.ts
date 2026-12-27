import type { Request, Response } from 'express';
import type Stripe from 'stripe';
import { config } from '../config';
import { prisma } from '../db';
import { ErrorHttp } from '../lib/errores';
import { stripe } from '../lib/pagos';
import { sincronizarPago } from '../lib/pedidos';

const EVENTOS = new Set([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.expired',
]);

/**
 * POST /api/stripe/webhook — Stripe avisa que algo pasó con un pago.
 * Esta ruta es pública: lo único que prueba que el aviso es de Stripe es la firma.
 */
export async function webhookStripe(req: Request, res: Response) {
  if (!stripe || !config.STRIPE_WEBHOOK_SECRET) throw new ErrorHttp(404, 'Stripe no está configurado.');

  let evento: Stripe.Event;
  try {
    evento = stripe.webhooks.constructEvent(
      req.body as Buffer,
      req.headers['stripe-signature'] ?? '',
      config.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    throw new ErrorHttp(400, 'Firma no válida.');
  }

  if (EVENTOS.has(evento.type)) {
    const sesion = evento.data.object as Stripe.Checkout.Session;
    const pedidoId = Number(sesion.metadata?.pedidoId);

    const pedido = Number.isInteger(pedidoId)
      ? await prisma.pedido.findUnique({ where: { id: pedidoId }, include: { items: true } })
      : null;

    // El aviso solo dice "mira este pedido": el estado real se consulta a Stripe.
    // Un id de sesión distinto significa que el evento es de otra base de datos.
    if (pedido && pedido.sesionPagoId === sesion.id) await sincronizarPago(pedido);
  }

  // Un 2xx le dice a Stripe que no reintente. Si algo falló arriba, el error
  // responde 500 y Stripe volverá a enviar el evento más tarde.
  res.json({ recibido: true });
}
