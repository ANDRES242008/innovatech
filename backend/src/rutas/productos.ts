import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import type { Prisma } from '../generated/prisma/client';
import { noEncontrado } from '../lib/errores';
import { aProducto } from '../lib/serializar';
import { normalizar } from '../lib/texto';
import { esquemaId, leer } from '../lib/validacion';

export const rutasProductos = Router();

export const SIN_MARCA = 'Otras';
const MAX_POR_PAGINA = 100;

const esquemaConsulta = z.object({
  q: z.string().trim().max(100).optional(),
  categoria: z.string().max(60).optional(),
  // ?marca=Sony&marca=LG llega como lista; ?marca=Sony llega como texto
  marca: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((valor) => (valor === undefined ? [] : Array.isArray(valor) ? valor : [valor])),
  min: z.coerce.number().min(0).optional(),
  max: z.coerce.number().min(0).optional(),
  ofertas: z.literal('1').optional(),
  ids: z
    .string()
    .regex(/^\d{1,9}(,\d{1,9}){0,99}$/, 'Usa hasta 100 ids separados por coma.')
    .optional(),
  orden: z.enum(['relevancia', 'precio-asc', 'precio-desc', 'descuento', 'nombre']).default('relevancia'),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(MAX_POR_PAGINA).default(24),
});

const ORDENES: Record<string, Prisma.ProductoOrderByWithRelationInput[]> = {
  relevancia: [{ id: 'asc' }],
  'precio-asc': [{ precio: 'asc' }, { id: 'asc' }],
  'precio-desc': [{ precio: 'desc' }, { id: 'asc' }],
  descuento: [{ descuento: 'desc' }, { id: 'asc' }],
  nombre: [{ nombre: 'asc' }, { id: 'asc' }],
};

function filtroDeMarcas(marcas: string[]): Prisma.ProductoWhereInput {
  const conNombre = marcas.filter((m) => m !== SIN_MARCA);
  const opciones: Prisma.ProductoWhereInput[] = [];
  if (conNombre.length > 0) opciones.push({ marca: { in: conNombre } });
  if (marcas.includes(SIN_MARCA)) opciones.push({ marca: null });
  return { OR: opciones };
}

// GET /api/productos — lista con búsqueda, filtros, orden y paginación
rutasProductos.get('/', async (req, res) => {
  const c = leer(esquemaConsulta, req.query);

  // Condiciones que no dependen de la marca
  const base: Prisma.ProductoWhereInput = {
    activo: true,
    ...(c.categoria && { categoriaId: c.categoria }),
    ...(c.ofertas && { descuento: { gt: 0 } }),
    ...((c.min !== undefined || c.max !== undefined) && { precio: { gte: c.min, lte: c.max } }),
    ...(c.ids && { id: { in: c.ids.split(',').map(Number) } }),
    // Cada palabra de la búsqueda debe aparecer en el texto normalizado
    ...(c.q && {
      AND: normalizar(c.q)
        .split(/\s+/)
        .filter(Boolean)
        .map((palabra) => ({ busqueda: { contains: palabra } })),
    }),
  };

  const filtro: Prisma.ProductoWhereInput =
    c.marca.length > 0 ? { AND: [base, filtroDeMarcas(c.marca)] } : base;

  // Tres consultas en paralelo: la página pedida, el total y el conteo por marca
  const [productos, total, porMarca] = await Promise.all([
    prisma.producto.findMany({
      where: filtro,
      orderBy: ORDENES[c.orden],
      skip: (c.pagina - 1) * c.porPagina,
      take: c.porPagina,
      include: { categoria: { select: { nombre: true } } },
    }),
    prisma.producto.count({ where: filtro }),
    // Las marcas se cuentan SIN el filtro de marca, para poder elegir varias
    prisma.producto.groupBy({ by: ['marca'], where: base, _count: { _all: true } }),
  ]);

  const marcas = porMarca
    .map((grupo) => ({ marca: grupo.marca ?? SIN_MARCA, total: grupo._count._all }))
    .sort((a, b) => {
      if (a.marca === SIN_MARCA) return 1;
      if (b.marca === SIN_MARCA) return -1;
      return b.total - a.total || a.marca.localeCompare(b.marca);
    });

  res.json({
    datos: productos.map(aProducto),
    total,
    pagina: c.pagina,
    porPagina: c.porPagina,
    paginas: Math.max(1, Math.ceil(total / c.porPagina)),
    marcas,
  });
});

// GET /api/productos/:id — un producto
rutasProductos.get('/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);

  const producto = await prisma.producto.findFirst({
    where: { id, activo: true },
    include: { categoria: { select: { nombre: true } } },
  });
  if (!producto) throw noEncontrado('El producto');

  res.json(aProducto(producto));
});
