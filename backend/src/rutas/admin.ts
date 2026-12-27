import { Router } from 'express';
import type { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { EstadoPedido } from '../generated/prisma/enums';
import type { Prisma } from '../generated/prisma/client';
import { CORREO_ADMIN_DEMO, OCULTO, nombreCorto, ocultarCorreo } from '../lib/demo';
import { ErrorHttp, noEncontrado } from '../lib/errores';
import { ESTADOS_VENDIDOS, SIGUIENTES } from '../lib/estados';
import { cloudinaryActivo, esquemaImagen, firmarSubida } from '../lib/imagenes';
import type { PedidoConItems } from '../lib/pagos';
import { cancelarPagado, cancelarPendiente } from '../lib/pedidos';
import { borrarResena } from '../lib/resenas';
import { aPedido, aProducto } from '../lib/serializar';
import { calcularDescuento, normalizar, textoDeBusqueda } from '../lib/texto';
import { esquemaId, leer } from '../lib/validacion';
import { autenticar, demoSoloLectura, soloAdmin, usuarioDe } from '../middlewares/autenticar';

export const rutasAdmin = Router();
rutasAdmin.use(autenticar, soloAdmin, demoSoloLectura); // en este orden, para TODO el panel

const POR_PAGINA = 20;
const STOCK_BAJO = 5;
const DIAS_GRAFICA = 30;

const paginacion = { pagina: z.coerce.number().int().min(1).max(10_000).default(1) };

// ---------- Resumen ----------

// GET /api/admin/resumen — cifras de los últimos 30 días
rutasAdmin.get('/resumen', async (_req, res) => {
  const desde = new Date(Date.now() - DIAS_GRAFICA * 24 * 60 * 60 * 1000);
  const vendidos = { estado: { in: ESTADOS_VENDIDOS }, pagadoEn: { gte: desde } } satisfies Prisma.PedidoWhereInput;

  const [ventas, porEstado, clientes, porDia, masVendidos, stockBajo] = await Promise.all([
    prisma.pedido.aggregate({ where: vendidos, _sum: { total: true }, _count: { _all: true } }),
    prisma.pedido.groupBy({ by: ['estado'], _count: { _all: true } }),
    prisma.usuario.count({ where: { rol: 'CLIENTE' } }),
    // SQL directo: Prisma no agrupa por día. generate_series incluye los días sin
    // ventas, y el día se calcula en la hora de El Salvador, no en UTC.
    prisma.$queryRaw<{ dia: string; total: number; pedidos: number }[]>`
      WITH dias AS (
        SELECT generate_series(hoy - ${DIAS_GRAFICA - 1}::int, hoy, interval '1 day')::date AS dia
        FROM (SELECT (now() AT TIME ZONE 'America/El_Salvador')::date AS hoy) h
      )
      SELECT to_char(d.dia, 'YYYY-MM-DD') AS dia,
             COALESCE(SUM(p.total), 0)::float8 AS total,
             COUNT(p.id)::int AS pedidos
      FROM dias d
      LEFT JOIN pedidos p
        ON (p.pagado_en AT TIME ZONE 'UTC' AT TIME ZONE 'America/El_Salvador')::date = d.dia
       AND p.estado IN ('PAGADO', 'ENVIADO', 'ENTREGADO')
      GROUP BY d.dia
      ORDER BY d.dia`,
    prisma.itemPedido.groupBy({
      by: ['productoId'],
      where: { pedido: vendidos },
      _sum: { cantidad: true },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: 5,
    }),
    prisma.producto.findMany({
      where: { activo: true, stock: { lte: STOCK_BAJO } },
      select: { id: true, nombre: true, stock: true },
      orderBy: [{ stock: 'asc' }, { id: 'asc' }],
      take: 8,
    }),
  ]);

  const nombres = await prisma.producto.findMany({
    where: { id: { in: masVendidos.map((m) => m.productoId) } },
    select: { id: true, nombre: true },
  });
  const nombreDe = new Map(nombres.map((p) => [p.id, p.nombre]));

  const total = Number(ventas._sum.total ?? 0);
  const pedidos = ventas._count._all;
  const conteo = new Map(porEstado.map((g) => [g.estado, g._count._all]));

  res.json({
    dias: DIAS_GRAFICA,
    ventas: total,
    pedidos,
    ticketPromedio: pedidos === 0 ? 0 : Math.round((total / pedidos) * 100) / 100,
    clientes,
    porEstado: Object.values(EstadoPedido).map((estado) => ({ estado, total: conteo.get(estado) ?? 0 })),
    porDia,
    masVendidos: masVendidos.map((m) => ({
      id: m.productoId,
      nombre: nombreDe.get(m.productoId) ?? '',
      unidades: m._sum.cantidad ?? 0,
    })),
    stockBajo,
  });
});

// ---------- Pedidos ----------

const conCliente = {
  items: { orderBy: { id: 'asc' } },
  usuario: { select: { nombre: true, correo: true } },
} satisfies Prisma.PedidoInclude;

type PedidoConCliente = PedidoConItems & { usuario: { nombre: string; correo: string } };

/** Pedido con los datos del cliente. En la demo pública, los datos personales salen ocultos. */
function aPedidoAdmin(p: PedidoConCliente, res: Response) {
  const pedido = aPedido(p);
  const base = { ...pedido, siguientes: SIGUIENTES[p.estado] };
  if (usuarioDe(res).correo !== CORREO_ADMIN_DEMO) return { ...base, cliente: p.usuario };

  return {
    ...base,
    cliente: { nombre: nombreCorto(p.usuario.nombre), correo: ocultarCorreo(p.usuario.correo) },
    entrega: {
      nombre: nombreCorto(p.nombre),
      telefono: OCULTO,
      departamento: p.departamento,
      direccion: OCULTO,
      referencias: p.referencias ? OCULTO : null,
    },
  };
}

// GET /api/admin/pedidos?estado=PAGADO&numero=12
rutasAdmin.get('/pedidos', async (req, res) => {
  const c = leer(
    z.object({
      ...paginacion,
      estado: z.enum(EstadoPedido).optional(),
      // Acepta "12", "000012" o "INV-000012"
      numero: z
        .string()
        .trim()
        .regex(/^(inv-)?\d{1,9}$/i, 'Escribe un número de pedido.')
        .transform((texto) => Number(texto.replace(/\D/g, '')))
        .optional(),
    }),
    req.query,
  );
  const where: Prisma.PedidoWhereInput = { estado: c.estado, id: c.numero };

  const [pedidos, total] = await Promise.all([
    prisma.pedido.findMany({
      where,
      include: conCliente,
      orderBy: { id: 'desc' },
      skip: (c.pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.pedido.count({ where }),
  ]);

  res.json({
    datos: pedidos.map((p) => aPedidoAdmin(p, res)),
    total,
    pagina: c.pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
  });
});

async function buscarPedido(id: number): Promise<PedidoConCliente> {
  const pedido = await prisma.pedido.findUnique({ where: { id }, include: conCliente });
  if (!pedido) throw noEncontrado('El pedido');
  return pedido;
}

// GET /api/admin/pedidos/:id
rutasAdmin.get('/pedidos/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  res.json(aPedidoAdmin(await buscarPedido(id), res));
});

// PATCH /api/admin/pedidos/:id — avanzar o cancelar
rutasAdmin.patch('/pedidos/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const { estado } = leer(z.object({ estado: z.enum(EstadoPedido) }), req.body);
  const pedido = await buscarPedido(id);

  if (!SIGUIENTES[pedido.estado].includes(estado)) {
    throw new ErrorHttp(409, `Un pedido ${pedido.estado} no puede pasar a ${estado}.`);
  }

  if (estado === 'CANCELADO') {
    if (pedido.estado === 'PAGADO') await cancelarPagado(pedido);
    else await cancelarPendiente(pedido);
  } else {
    const ahora = new Date();
    const { count } = await prisma.pedido.updateMany({
      where: { id, estado: pedido.estado }, // por si otro administrador lo cambió primero
      data: { estado, ...(estado === 'ENVIADO' ? { enviadoEn: ahora } : { entregadoEn: ahora }) },
    });
    if (count === 0) throw new ErrorHttp(409, 'El pedido cambió mientras lo editabas. Recarga la página.');
  }

  res.json(aPedidoAdmin(await buscarPedido(id), res));
});

// ---------- Productos ----------

const dinero = (mensaje: string) =>
  z
    .number(mensaje)
    .min(0.5, 'El mínimo es $0.50.') // mínimo que acepta Stripe en USD
    .max(99_999, 'El máximo es $99,999.')
    .refine((valor) => Math.abs(valor * 100 - Math.round(valor * 100)) < 1e-6, 'Usa como máximo 2 decimales.');

const esquemaProducto = z
  .object({
    nombre: z.string().trim().min(3, 'Escribe el nombre del producto.').max(150),
    marca: z.string().trim().max(60).nullable().transform((marca) => marca || null),
    categoria: z.string().min(1, 'Elige una categoría.').max(60),
    precio: dinero('Escribe el precio.'),
    precioOriginal: dinero('Escribe un precio válido.').nullable(),
    imagen: esquemaImagen,
    especificaciones: z
      .record(z.string().trim().min(1).max(120), z.string().trim().min(1).max(1000))
      .refine((specs) => Object.keys(specs).length <= 30, 'Máximo 30 especificaciones.'),
    stock: z.number('Escribe las existencias.').int('Sin decimales.').min(0).max(100_000),
    activo: z.boolean(),
  })
  .refine((p) => p.precioOriginal === null || p.precioOriginal > p.precio, {
    path: ['precioOriginal'],
    message: 'Debe ser mayor que el precio actual.',
  });

/** Convierte el formulario en columnas, incluidas las calculadas. */
async function aColumnas(datos: z.infer<typeof esquemaProducto>) {
  const { categoria: categoriaId, ...resto } = datos;
  const categoria = await prisma.categoria.findUnique({ where: { id: categoriaId } });
  if (!categoria) {
    throw new ErrorHttp(400, 'Datos inválidos.', { categoria: 'La categoría no existe.' });
  }
  return {
    ...resto,
    categoriaId,
    descuento: calcularDescuento(datos.precio, datos.precioOriginal),
    busqueda: textoDeBusqueda(datos.nombre, datos.marca, categoria.nombre),
  };
}

const conCategoria = { categoria: { select: { nombre: true } } } satisfies Prisma.ProductoInclude;
type FilaProducto = Prisma.ProductoGetPayload<{ include: typeof conCategoria }>;
const aProductoAdmin = (p: FilaProducto) => ({ ...aProducto(p), activo: p.activo });

const FILTROS_ESTADO: Record<string, Prisma.ProductoWhereInput> = {
  activos: { activo: true },
  inactivos: { activo: false },
  'stock-bajo': { activo: true, stock: { lte: STOCK_BAJO } },
};

// GET /api/admin/productos — incluye los inactivos
rutasAdmin.get('/productos', async (req, res) => {
  const c = leer(
    z.object({
      ...paginacion,
      q: z.string().trim().max(100).default(''),
      estado: z.enum(['activos', 'inactivos', 'stock-bajo']).optional(),
    }),
    req.query,
  );
  const palabras = normalizar(c.q).split(/\s+/).filter(Boolean);
  const where: Prisma.ProductoWhereInput = {
    ...(c.estado && FILTROS_ESTADO[c.estado]),
    AND: palabras.map((palabra) => ({ busqueda: { contains: palabra } })),
  };

  const [productos, total] = await Promise.all([
    prisma.producto.findMany({
      where,
      include: conCategoria,
      orderBy: { id: 'desc' },
      skip: (c.pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
    }),
    prisma.producto.count({ where }),
  ]);

  res.json({
    datos: productos.map(aProductoAdmin),
    total,
    pagina: c.pagina,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
  });
});

// GET /api/admin/productos/:id
rutasAdmin.get('/productos/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const producto = await prisma.producto.findUnique({ where: { id }, include: conCategoria });
  if (!producto) throw noEncontrado('El producto');
  res.json(aProductoAdmin(producto));
});

// POST /api/admin/productos
rutasAdmin.post('/productos', async (req, res) => {
  const data = await aColumnas(leer(esquemaProducto, req.body));
  const producto = await prisma.producto.create({ data, include: conCategoria });
  res.status(201).json(aProductoAdmin(producto));
});

// PUT /api/admin/productos/:id
rutasAdmin.put('/productos/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  // stockLeido: el stock que el administrador tenía en pantalla al empezar a editar
  const { stockLeido } = leer(z.object({ stockLeido: z.number().int() }), req.body);
  const data = await aColumnas(leer(esquemaProducto, req.body));

  // Bloqueo optimista: si hubo una venta mientras se editaba, guardar pisaría
  // el stock nuevo con el viejo. El `where` lo detecta y no guarda nada.
  const { count } = await prisma.producto.updateMany({ where: { id, stock: stockLeido }, data });
  const producto = await prisma.producto.findUnique({ where: { id }, include: conCategoria });
  if (!producto) throw noEncontrado('El producto');
  if (count === 0) {
    throw new ErrorHttp(409, `El stock cambió de ${stockLeido} a ${producto.stock} mientras editabas.`, {
      stock: `Ahora hay ${producto.stock}. Recarga la página para continuar.`,
    });
  }
  res.json(aProductoAdmin(producto));
});

// DELETE /api/admin/productos/:id
// Borrado lógico: el producto deja de venderse, pero los pedidos viejos lo conservan.
rutasAdmin.delete('/productos/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  const { count } = await prisma.producto.updateMany({ where: { id }, data: { activo: false } });
  if (count === 0) throw noEncontrado('El producto');
  res.status(204).end();
});

// POST /api/admin/imagenes/firma — permiso para subir una imagen a Cloudinary
rutasAdmin.post('/imagenes/firma', (_req, res) => {
  if (!cloudinaryActivo) throw new ErrorHttp(503, 'La subida de imágenes no está configurada.');
  res.json(firmarSubida());
});

// ---------- Reseñas ----------

// DELETE /api/admin/resenas/:id — moderación
rutasAdmin.delete('/resenas/:id', async (req, res) => {
  const { id } = leer(esquemaId, req.params);
  if (!(await borrarResena({ id }))) throw noEncontrado('La reseña');
  res.status(204).end();
});
