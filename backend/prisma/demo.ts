/**
 * Datos de ejemplo para que el panel no aparezca vacío: 40 pedidos del usuario
 * demo repartidos en los últimos 30 días. También repone el stock bajo.
 * Son datos inventados y pertenecen solo a la cuenta de demostración.
 *
 *   npm run db:demo      (se puede repetir: mueve los mismos pedidos a fechas recientes)
 */
import { prisma } from '../src/db';
import type { EstadoPedido } from '../src/generated/prisma/client';
import { CORREO_DEMO } from '../src/lib/demo';
import { aCentavos, aDolares } from '../src/lib/dinero';
import { DEPARTAMENTOS, costoDeEnvio } from '../src/lib/envio';

const TOTAL_PEDIDOS = 40;
const DIA = 24 * 60 * 60 * 1000;

/** Azar repetible: con la misma semilla salen siempre los mismos datos. */
function crearAzar(semilla: number) {
  let estado = semilla;
  return (max: number) => {
    estado = (estado * 1103515245 + 12345) % 2147483648;
    return Math.floor((estado / 2147483648) * max);
  };
}

const usuario = await prisma.usuario.findUnique({ where: { correo: CORREO_DEMO } });
const productos = await prisma.producto.findMany({
  where: { activo: true, precio: { lt: 400 } },
  orderBy: { id: 'asc' },
  take: 60,
});
if (!usuario || productos.length === 0) throw new Error('Ejecuta primero: npm run db:seed');

const azar = crearAzar(2026);
for (let i = 0; i < TOTAL_PEDIDOS; i++) {
  const claveIdempotencia = `demo-${i}`;
  const elegidos = new Set(Array.from({ length: 1 + azar(3) }, () => productos[azar(productos.length)]!));
  const items = [...elegidos].map((p) => ({
    productoId: p.id,
    nombre: p.nombre,
    imagen: p.imagen,
    precioUnitario: p.precio,
    cantidad: 1 + azar(2),
  }));
  const departamento = DEPARTAMENTOS[azar(DEPARTAMENTOS.length)]!;
  const subtotal = items.reduce((suma, it) => suma + aCentavos(it.precioUnitario) * it.cantidad, 0);
  const envio = costoDeEnvio(departamento, subtotal);

  const edad = azar(30); // días de antigüedad: los más viejos ya se entregaron
  const pagadoEn = new Date(Date.now() - edad * DIA - azar(DIA / 4));
  const estado: EstadoPedido = edad > 6 ? 'ENTREGADO' : edad > 2 ? 'ENVIADO' : 'PAGADO';
  const fechas = {
    estado,
    creadoEn: new Date(pagadoEn.getTime() - 5 * 60_000),
    expiraEn: new Date(pagadoEn.getTime() + 30 * 60_000),
    pagadoEn,
    enviadoEn: estado === 'PAGADO' ? null : new Date(pagadoEn.getTime() + DIA),
    entregadoEn: estado === 'ENTREGADO' ? new Date(pagadoEn.getTime() + 3 * DIA) : null,
    canceladoEn: null,
    reembolsadoEn: null,
  };

  await prisma.pedido.upsert({
    where: { usuarioId_claveIdempotencia: { usuarioId: usuario.id, claveIdempotencia } },
    update: fechas,
    create: {
      ...fechas,
      usuarioId: usuario.id,
      claveIdempotencia,
      subtotal: aDolares(subtotal),
      envio: aDolares(envio),
      total: aDolares(subtotal + envio),
      nombre: 'Usuario Demo',
      telefono: '7000-0000',
      departamento,
      direccion: 'Dirección de ejemplo, casa 1',
      items: { create: items },
    },
  });
}

const { count } = await prisma.producto.updateMany({ where: { stock: { lte: 5 } }, data: { stock: 25 } });
console.log(`Listo: ${TOTAL_PEDIDOS} pedidos de ejemplo y ${count} productos con stock repuesto.`);
await prisma.$disconnect();
