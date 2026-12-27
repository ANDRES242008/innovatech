import { Router } from 'express';
import { prisma } from '../db';

export const rutasCategorias = Router();

// GET /api/categorias — lista con el total de productos activos de cada una
rutasCategorias.get('/', async (_req, res) => {
  const categorias = await prisma.categoria.findMany({
    orderBy: { orden: 'asc' },
    include: { _count: { select: { productos: { where: { activo: true } } } } },
  });

  res.json(categorias.map((c) => ({ id: c.id, nombre: c.nombre, total: c._count.productos })));
});
