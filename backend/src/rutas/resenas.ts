import { Router } from 'express';
import type { Request } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { nombreCorto } from '../lib/demo';
import { ErrorHttp, noEncontrado } from '../lib/errores';
import { ESTADOS_VENDIDOS } from '../lib/estados';
import { borrarResena, guardarResena } from '../lib/resenas';
import { leer } from '../lib/validacion';
import { autenticar, usuarioDe } from '../middlewares/autenticar';

// mergeParams: permite leer :productoId, que está en la ruta del archivo app.ts
export const rutasResenas = Router({ mergeParams: true });

const POR_PAGINA = 5;

const esquemaResena = z.object({
  estrellas: z.number().int().min(1, 'Elige de 1 a 5 estrellas.').max(5),
  comentario: z.string().trim().max(500, 'Máximo 500 caracteres.').nullish(),
});

const idProducto = (req: Request) =>
  leer(z.object({ productoId: z.coerce.number().int().positive().max(2_000_000_000) }), req.params).productoId;

/** Solo opina quien compró el producto. */
async function loCompro(usuarioId: number, productoId: number): Promise<boolean> {
  const compra = await prisma.itemPedido.findFirst({
    where: { productoId, pedido: { usuarioId, estado: { in: ESTADOS_VENDIDOS } } },
    select: { id: true },
  });
  return compra !== null;
}

// GET /api/productos/:productoId/resenas — públicas
rutasResenas.get('/', async (req, res) => {
  const productoId = idProducto(req);
  const { pagina } = leer(z.object({ pagina: z.coerce.number().int().min(1).max(10_000).default(1) }), req.query);

  const [resenas, porEstrellas] = await Promise.all([
    prisma.resena.findMany({
      where: { productoId },
      include: { usuario: { select: { nombre: true } } },
      orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.resena.groupBy({ by: ['estrellas'], where: { productoId }, _count: { _all: true } }),
  ]);

  const conteo = new Map(porEstrellas.map((g) => [g.estrellas, g._count._all]));
  const distribucion = [5, 4, 3, 2, 1].map((estrellas) => ({ estrellas, total: conteo.get(estrellas) ?? 0 }));
  const total = distribucion.reduce((suma, d) => suma + d.total, 0);
  const puntos = distribucion.reduce((suma, d) => suma + d.estrellas * d.total, 0);

  res.json({
    promedio: total === 0 ? 0 : Math.round((puntos / total) * 100) / 100,
    total,
    distribucion,
    pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
    datos: resenas.map((r) => ({
      id: r.id,
      autor: nombreCorto(r.usuario.nombre), // nunca el nombre completo
      estrellas: r.estrellas,
      comentario: r.comentario,
      creadoEn: r.creadoEn,
    })),
  });
});

// GET /api/productos/:productoId/resenas/mia — ¿puedo opinar? ¿qué opiné?
rutasResenas.get('/mia', autenticar, async (req, res) => {
  const productoId = idProducto(req);
  const usuarioId = usuarioDe(res).id;
  const [resena, puedeOpinar] = await Promise.all([
    prisma.resena.findUnique({
      where: { usuarioId_productoId: { usuarioId, productoId } },
      select: { estrellas: true, comentario: true },
    }),
    loCompro(usuarioId, productoId),
  ]);
  res.json({ resena, puedeOpinar });
});

// PUT /api/productos/:productoId/resenas/mia — crear o reemplazar
rutasResenas.put('/mia', autenticar, async (req, res) => {
  const productoId = idProducto(req);
  const datos = leer(esquemaResena, req.body);
  const usuarioId = usuarioDe(res).id;

  if (!(await loCompro(usuarioId, productoId))) {
    throw new ErrorHttp(403, 'Solo puedes opinar sobre productos que compraste.');
  }
  await guardarResena(usuarioId, productoId, datos.estrellas, datos.comentario || null);
  res.status(204).end();
});

// DELETE /api/productos/:productoId/resenas/mia
rutasResenas.delete('/mia', autenticar, async (req, res) => {
  const productoId = idProducto(req);
  const usuarioId = usuarioDe(res).id;
  if (!(await borrarResena({ usuarioId, productoId }))) throw noEncontrado('La reseña');
  res.status(204).end();
});
