import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { esquemaImagen } from '../lib/imagenes';
import { leer } from '../lib/validacion';
import { autenticar, usuarioDe } from '../middlewares/autenticar';

export const rutasCarrito = Router();
rutasCarrito.use(autenticar);

const MAX_CANTIDAD = 99;
const MAX_ITEMS = 100;

const esquemaItems = z.object({
  items: z
    .array(
      z.object({
        id: z.number().int().positive().max(2_000_000_000),
        cantidad: z.number().int().min(1).max(MAX_CANTIDAD),
        imagen: esquemaImagen.nullable().default(null),
      }),
    )
    .max(MAX_ITEMS),
});

type Item = z.infer<typeof esquemaItems>['items'][number];

async function leerCarrito(usuarioId: number): Promise<Item[]> {
  const filas = await prisma.itemCarrito.findMany({
    where: { usuarioId, producto: { activo: true } },
    orderBy: { productoId: 'asc' },
  });
  return filas.map((f) => ({ id: f.productoId, cantidad: f.cantidad, imagen: f.imagen }));
}

/** Reemplaza el carrito del usuario. Ignora los productos que no existen. */
async function guardarCarrito(usuarioId: number, items: Item[]): Promise<Item[]> {
  // Si un id viene repetido, gana el último
  const porId = new Map(items.map((item) => [item.id, item]));

  const existentes = await prisma.producto.findMany({
    where: { id: { in: [...porId.keys()] }, activo: true },
    select: { id: true },
  });
  const validos = existentes.map((p) => porId.get(p.id)!);

  // Transacción: borrar e insertar ocurren juntos o no ocurren
  await prisma.$transaction([
    prisma.itemCarrito.deleteMany({ where: { usuarioId } }),
    prisma.itemCarrito.createMany({
      data: validos.map((item) => ({
        usuarioId,
        productoId: item.id,
        cantidad: item.cantidad,
        imagen: item.imagen,
      })),
    }),
  ]);

  return leerCarrito(usuarioId);
}

// GET /api/carrito
rutasCarrito.get('/', async (_req, res) => {
  res.json({ items: await leerCarrito(usuarioDe(res).id) });
});

// PUT /api/carrito — reemplaza el carrito completo
rutasCarrito.put('/', async (req, res) => {
  const { items } = leer(esquemaItems, req.body);
  res.json({ items: await guardarCarrito(usuarioDe(res).id, items) });
});

// POST /api/carrito/fusionar — une el carrito del navegador con el guardado (al iniciar sesión)
rutasCarrito.post('/fusionar', async (req, res) => {
  const { items: locales } = leer(esquemaItems, req.body);
  const usuarioId = usuarioDe(res).id;

  const fusion = new Map((await leerCarrito(usuarioId)).map((item) => [item.id, item]));
  for (const local of locales) {
    const guardado = fusion.get(local.id);
    // Se queda la cantidad mayor (no la suma): repetir la fusión no duplica nada
    fusion.set(local.id, {
      id: local.id,
      cantidad: Math.max(local.cantidad, guardado?.cantidad ?? 0),
      imagen: local.imagen ?? guardado?.imagen ?? null,
    });
  }

  res.json({ items: await guardarCarrito(usuarioId, [...fusion.values()].slice(0, MAX_ITEMS)) });
});
