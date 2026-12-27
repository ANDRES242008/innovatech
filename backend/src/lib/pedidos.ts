import { prisma } from '../db';
import type { Prisma } from '../generated/prisma/client';
import { enviarConfirmacion } from './correo';
import { aCentavos, aDolares } from './dinero';
import { costoDeEnvio } from './envio';
import type { Departamento } from './envio';
import { ErrorHttp, noEncontrado } from './errores';
import { PROVEEDOR_ACTIVO, cerrarPago, consultarPago, iniciarPago, reembolsar } from './pagos';
import type { PedidoConItems, ResultadoPago } from './pagos';

/** Tiempo para pagar. Stripe exige un mínimo de 30 minutos; se deja un margen. */
const MINUTOS_PARA_PAGAR = 35;
const MAX_PENDIENTES = 5;

// Una instrucción por producto: con la base de datos lejos, los 5 s por defecto no alcanzan
const TRANSACCION = { timeout: 15_000 };

export interface DatosPedido {
  claveIdempotencia: string;
  nombre: string;
  telefono: string;
  departamento: Departamento;
  direccion: string;
  referencias?: string | null;
  items: { id: number; cantidad: number }[];
  totalEsperado: number;
}

const conItems = { items: { orderBy: { id: 'asc' } } } satisfies Prisma.PedidoInclude;

const buscar = (id: number) => prisma.pedido.findUnique({ where: { id }, include: conItems });

/** Pedido del usuario. Uno ajeno responde igual que uno que no existe. */
export async function pedidoPropio(id: number, usuarioId: number): Promise<PedidoConItems> {
  const pedido = await prisma.pedido.findFirst({ where: { id, usuarioId }, include: conItems });
  if (!pedido) throw noEncontrado('El pedido');
  return pedido;
}

/** Suma o resta stock siempre en el mismo orden: así dos transacciones no se bloquean entre sí. */
const enOrden = <T extends { productoId: number }>(items: T[]) =>
  [...items].sort((a, b) => a.productoId - b.productoId);

// ---------- Crear ----------

/**
 * Crea el pedido y aparta el stock en UNA transacción: si falta un producto,
 * no se crea nada. Los precios salen de la base de datos; del navegador solo
 * se aceptan ids y cantidades.
 */
async function guardarPedido(usuarioId: number, datos: DatosPedido): Promise<PedidoConItems> {
  return prisma.$transaction(async (tx) => {
    const items = enOrden(datos.items.map((it) => ({ productoId: it.id, cantidad: it.cantidad })));
    const productos = await tx.producto.findMany({ where: { id: { in: items.map((it) => it.productoId) } } });
    const porId = new Map(productos.map((p) => [p.id, p]));

    const detalles: Record<string, string> = {};
    for (const { productoId, cantidad } of items) {
      // Restar solo si alcanza, en una sola instrucción. Leer primero y restar
      // después permitiría que dos compras simultáneas vendan la última unidad.
      const { count } = await tx.producto.updateMany({
        where: { id: productoId, activo: true, stock: { gte: cantidad } },
        data: { stock: { decrement: cantidad } },
      });
      if (count === 0) {
        const producto = porId.get(productoId);
        const disponible = producto?.activo ? producto.stock : 0;
        detalles[`producto-${productoId}`] =
          `${producto?.nombre ?? 'Un producto'}: ${disponible > 0 ? `solo quedan ${disponible}` : 'agotado'}.`;
      }
    }
    // Lanzar un error dentro de la transacción deshace todo lo anterior
    if (Object.keys(detalles).length > 0) {
      throw new ErrorHttp(409, 'No hay existencias suficientes.', detalles);
    }

    const lineas = items.map(({ productoId, cantidad }) => {
      const p = porId.get(productoId)!;
      return { productoId, cantidad, nombre: p.nombre, imagen: p.imagen, precioUnitario: p.precio };
    });
    const subtotal = lineas.reduce((suma, it) => suma + aCentavos(it.precioUnitario) * it.cantidad, 0);
    const envio = costoDeEnvio(datos.departamento, subtotal);
    const total = subtotal + envio;

    // El cliente debe pagar exactamente lo que vio en pantalla
    if (total !== aCentavos(datos.totalEsperado)) {
      throw new ErrorHttp(409, 'Los precios cambiaron. Revisa el nuevo total antes de pagar.');
    }

    return tx.pedido.create({
      data: {
        usuarioId,
        claveIdempotencia: datos.claveIdempotencia,
        proveedor: PROVEEDOR_ACTIVO,
        subtotal: aDolares(subtotal),
        envio: aDolares(envio),
        total: aDolares(total),
        nombre: datos.nombre,
        telefono: datos.telefono,
        departamento: datos.departamento,
        direccion: datos.direccion,
        referencias: datos.referencias || null,
        expiraEn: new Date(Date.now() + MINUTOS_PARA_PAGAR * 60_000),
        items: { create: lineas },
      },
      include: conItems,
    });
  }, TRANSACCION);
}

const esClaveRepetida = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';

export async function crearPedido(usuarioId: number, datos: DatosPedido): Promise<PedidoConItems> {
  const repetido = () =>
    prisma.pedido.findUnique({
      where: { usuarioId_claveIdempotencia: { usuarioId, claveIdempotencia: datos.claveIdempotencia } },
      include: conItems,
    });

  // Doble clic o reintento: misma clave, mismo pedido
  const existente = await repetido();
  if (existente) return prepararPago(existente);

  await liberarVencidos();

  // Un pedido sin pagar aparta stock: se limita cuántos puede tener cada cuenta
  const pendientes = await prisma.pedido.count({ where: { usuarioId, estado: 'PENDIENTE' } });
  if (pendientes >= MAX_PENDIENTES) {
    throw new ErrorHttp(409, `Tienes ${pendientes} pedidos sin pagar. Paga o cancela alguno primero.`);
  }

  let pedido: PedidoConItems;
  try {
    pedido = await guardarPedido(usuarioId, datos);
  } catch (error) {
    // Dos peticiones simultáneas con la misma clave: la restricción UNIQUE
    // rechaza la segunda, que devuelve el pedido de la primera
    const otro = esClaveRepetida(error) ? await repetido() : null;
    if (!otro) throw error;
    pedido = otro;
  }
  return prepararPago(pedido);
}

/** Se asegura de que un pedido pendiente tenga página de pago. */
export async function prepararPago(pedido: PedidoConItems): Promise<PedidoConItems> {
  if (pedido.estado !== 'PENDIENTE' || pedido.urlPago) return pedido;

  // La llamada a Stripe va FUERA de la transacción: una petición de red lenta
  // no debe mantener filas bloqueadas en la base de datos
  let pago: Awaited<ReturnType<typeof iniciarPago>>;
  try {
    pago = await iniciarPago(pedido);
  } catch (error) {
    console.error(`Pedido ${pedido.id}: no se pudo iniciar el pago.`, error);
    await cancelarYDevolver(pedido);
    throw new ErrorHttp(502, 'No se pudo iniciar el pago. No se hizo ningún cargo. Intenta de nuevo.');
  }

  const { count } = await prisma.pedido.updateMany({
    where: { id: pedido.id, estado: 'PENDIENTE' },
    data: { sesionPagoId: pago.sesionId, urlPago: pago.url },
  });
  const actualizado = (await buscar(pedido.id))!;
  // Lo cancelaron mientras se creaba la página de pago: hay que cerrarla
  if (count === 0) await cerrarPago({ ...actualizado, sesionPagoId: pago.sesionId });
  return actualizado;
}

// ---------- Confirmar ----------

/**
 * Marca el pedido como pagado. La llaman el webhook, la página de regreso y la
 * tarea periódica, a veces a la vez y con el mismo pago. Solo la primera hace
 * el trabajo: el `where` exige que siga PENDIENTE.
 */
export async function confirmarPago(id: number, pagoId: string | null): Promise<void> {
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: { ...conItems, usuario: { select: { correo: true } } },
  });
  if (!pedido) throw noEncontrado('El pedido');

  const confirmado = await prisma.$transaction(async (tx) => {
    const { count } = await tx.pedido.updateMany({
      where: { id, estado: 'PENDIENTE' },
      data: { estado: 'PAGADO', pagadoEn: new Date(), pagoId },
    });
    if (count === 0) return false;

    // Lo comprado sale del carrito guardado
    await tx.itemCarrito.deleteMany({
      where: { usuarioId: pedido.usuarioId, productoId: { in: pedido.items.map((it) => it.productoId) } },
    });
    return true;
  });

  if (confirmado) {
    void enviarConfirmacion(pedido.usuario.correo, pedido);
    return;
  }

  // Llegó un pago para un pedido ya cancelado: se devuelve el dinero
  const actual = (await buscar(id))!;
  if (actual.estado === 'CANCELADO' && !actual.reembolsadoEn && pagoId) {
    await reembolsar(actual, pagoId);
    await prisma.pedido.update({ where: { id }, data: { pagoId, reembolsadoEn: new Date() } });
  }
}

/** Pregunta al proveedor y actualiza el pedido según la respuesta. */
export async function sincronizarPago(pedido: PedidoConItems): Promise<PedidoConItems> {
  // Un pedido cancelado también se revisa: pudo llegar un pago tarde que hay que devolver
  const porRevisar = pedido.estado === 'PENDIENTE' || (pedido.estado === 'CANCELADO' && !pedido.reembolsadoEn);
  if (!porRevisar) return pedido;
  await aplicarResultado(pedido, await consultarPago(pedido));
  return (await buscar(pedido.id))!;
}

async function aplicarResultado(pedido: PedidoConItems, resultado: ResultadoPago) {
  if (resultado.estado === 'pagado') await confirmarPago(pedido.id, resultado.pagoId);
  if (resultado.estado === 'cerrado') await cancelarYDevolver(pedido);
}

// ---------- Cancelar ----------

/** Cancela y regresa el stock, solo si el pedido sigue en `desde`. */
async function cancelarYDevolver(
  pedido: PedidoConItems,
  desde: 'PENDIENTE' | 'PAGADO' = 'PENDIENTE',
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const ahora = new Date();
    const { count } = await tx.pedido.updateMany({
      where: { id: pedido.id, estado: desde },
      data: {
        estado: 'CANCELADO',
        canceladoEn: ahora,
        ...(desde === 'PAGADO' && { reembolsadoEn: ahora }),
      },
    });
    if (count === 0) return false; // otra petición ya lo cambió: no devolver stock dos veces

    for (const it of enOrden(pedido.items)) {
      await tx.producto.update({
        where: { id: it.productoId },
        data: { stock: { increment: it.cantidad } },
      });
    }
    return true;
  }, TRANSACCION);
}

/** Cancela un pedido sin pagar. Si resulta que ya se pagó, lo confirma. */
export async function cancelarPendiente(pedido: PedidoConItems): Promise<PedidoConItems> {
  if (pedido.estado !== 'PENDIENTE') throw new ErrorHttp(409, 'Este pedido ya no se puede cancelar.');
  await aplicarResultado(pedido, await cerrarPago(pedido));
  return (await buscar(pedido.id))!;
}

/** Cancela un pedido pagado: primero el reembolso, después el cambio de estado. */
export async function cancelarPagado(pedido: PedidoConItems): Promise<void> {
  await reembolsar(pedido);
  if (!(await cancelarYDevolver(pedido, 'PAGADO'))) {
    throw new ErrorHttp(409, 'El pedido cambió mientras lo editabas. Recarga la página.');
  }
}

/** Cancela los pedidos que nadie pagó a tiempo. */
export async function liberarVencidos(): Promise<void> {
  const vencidos = await prisma.pedido.findMany({
    where: { estado: 'PENDIENTE', expiraEn: { lt: new Date() } },
    include: conItems,
    orderBy: { expiraEn: 'asc' },
    take: 20,
  });
  for (const pedido of vencidos) {
    try {
      await aplicarResultado(pedido, await cerrarPago(pedido));
    } catch (error) {
      console.error(`Pedido ${pedido.id}: no se pudo liberar.`, error); // se reintenta en la próxima vuelta
    }
  }
}
