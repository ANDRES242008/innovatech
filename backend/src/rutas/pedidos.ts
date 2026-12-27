import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { DEPARTAMENTOS } from '../lib/envio';
import { ErrorHttp } from '../lib/errores';
import {
  cancelarPendiente,
  confirmarPago,
  crearPedido,
  pedidoPropio,
  prepararPago,
  sincronizarPago,
} from '../lib/pedidos';
import { aPedido } from '../lib/serializar';
import { esquemaId, leer } from '../lib/validacion';
import { autenticar, usuarioDe } from '../middlewares/autenticar';
import { esquemaTelefono } from './perfil';

export const rutasPedidos = Router();
rutasPedidos.use(autenticar);

const POR_PAGINA = 10;

const esquemaPedido = z.object({
  claveIdempotencia: z.uuid(),
  nombre: z.string().trim().min(3, 'Escribe tu nombre completo.').max(80),
  telefono: esquemaTelefono,
  departamento: z.enum(DEPARTAMENTOS, 'Elige un departamento.'),
  direccion: z.string().trim().min(10, 'Escribe una dirección más completa.').max(200),
  referencias: z.string().trim().max(200).nullish(),
  items: z
    .array(
      z.object({
        id: z.number().int().positive().max(2_000_000_000),
        cantidad: z.number().int().min(1).max(99),
      }),
    )
    .min(1, 'El carrito está vacío.')
    .max(50, 'Máximo 50 productos distintos por pedido.')
    .refine((items) => new Set(items.map((it) => it.id)).size === items.length, 'Hay productos repetidos.'),
  totalEsperado: z.number().positive().max(9_999_999),
});

// POST /api/pedidos — crea el pedido y devuelve dónde pagarlo
rutasPedidos.post('/', async (req, res) => {
  const datos = leer(esquemaPedido, req.body);
  const pedido = await crearPedido(usuarioDe(res).id, datos);
  res.status(201).json({
    pedido: aPedido(pedido),
    urlPago: pedido.estado === 'PENDIENTE' ? pedido.urlPago : null,
  });
});

// GET /api/pedidos — historial del usuario
rutasPedidos.get('/', async (req, res) => {
  const { pagina } = leer(z.object({ pagina: z.coerce.number().int().min(1).max(10_000).default(1) }), req.query);
  const where = { usuarioId: usuarioDe(res).id };

  const [pedidos, total] = await Promise.all([
    prisma.pedido.findMany({
      where,
      include: { items: { orderBy: { id: 'asc' } } },
      orderBy: { id: 'desc' },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.pedido.count({ where }),
  ]);

  res.json({
    datos: pedidos.map(aPedido),
    total,
    pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
  });
});

// GET /api/pedidos/:id
rutasPedidos.get('/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  res.json(aPedido(await pedidoPropio(id, usuarioDe(res).id)));
});

// POST /api/pedidos/:id/verificar — al volver de Stripe, por si el webhook aún no llegó
rutasPedidos.post('/:id/verificar', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  res.json(aPedido(await sincronizarPago(await pedidoPropio(id, usuarioDe(res).id))));
});

// POST /api/pedidos/:id/pagar — retomar un pedido sin pagar
rutasPedidos.post('/:id/pagar', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const pedido = await prepararPago(await pedidoPropio(id, usuarioDe(res).id));
  if (pedido.estado !== 'PENDIENTE' || pedido.expiraEn < new Date()) {
    throw new ErrorHttp(409, 'Este pedido ya no se puede pagar.');
  }
  res.json({ urlPago: pedido.urlPago });
});

// POST /api/pedidos/:id/cancelar — solo si no se ha pagado
rutasPedidos.post('/:id/cancelar', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  res.json(aPedido(await cancelarPendiente(await pedidoPropio(id, usuarioDe(res).id))));
});

// POST /api/pedidos/:id/pago-simulado — solo para pedidos creados sin Stripe
rutasPedidos.post('/:id/pago-simulado', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const usuarioId = usuarioDe(res).id;
  const pedido = await pedidoPropio(id, usuarioId);

  if (pedido.proveedor !== 'SIMULADO') throw new ErrorHttp(403, 'Este pedido se paga con Stripe.');
  if (pedido.estado !== 'PENDIENTE' || pedido.expiraEn < new Date()) {
    throw new ErrorHttp(409, 'Este pedido ya no se puede pagar.');
  }

  await confirmarPago(id, `simulado_${id}`);
  res.json(aPedido(await pedidoPropio(id, usuarioId)));
});
