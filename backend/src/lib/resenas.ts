import { prisma } from '../db';
import type { Prisma } from '../generated/prisma/client';

type Transaccion = Prisma.TransactionClient;

/**
 * Bloquea la fila del producto hasta que termine la transacción. Sin esto, dos
 * reseñas simultáneas calcularían el promedio sin verse la una a la otra.
 */
const bloquearProducto = (tx: Transaccion, id: number) =>
  tx.$queryRaw`SELECT id FROM productos WHERE id = ${id} FOR UPDATE`;

async function recalcular(tx: Transaccion, productoId: number) {
  const { _avg, _count } = await tx.resena.aggregate({
    where: { productoId },
    _avg: { estrellas: true },
    _count: { _all: true },
  });
  await tx.producto.update({
    where: { id: productoId },
    data: { resenasTotal: _count._all, resenasPromedio: Math.round((_avg.estrellas ?? 0) * 100) / 100 },
  });
}

export async function guardarResena(
  usuarioId: number,
  productoId: number,
  estrellas: number,
  comentario: string | null,
) {
  await prisma.$transaction(async (tx) => {
    await bloquearProducto(tx, productoId);
    await tx.resena.upsert({
      where: { usuarioId_productoId: { usuarioId, productoId } },
      create: { usuarioId, productoId, estrellas, comentario },
      update: { estrellas, comentario, creadoEn: new Date() },
    });
    await recalcular(tx, productoId);
  });
}

/** Devuelve false si la reseña no existía. */
export async function borrarResena(
  cual: { id: number } | { usuarioId: number; productoId: number },
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const resena = await tx.resena.findFirst({ where: cual });
    if (!resena) return false;
    await bloquearProducto(tx, resena.productoId);
    await tx.resena.deleteMany({ where: { id: resena.id } });
    await recalcular(tx, resena.productoId);
    return true;
  });
}
