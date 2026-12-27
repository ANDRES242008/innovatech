import type { Producto } from '../generated/prisma/client';
import { aCentavos, aDolares, ivaIncluido } from './dinero';
import type { PedidoConItems } from './pagos';

type ProductoConCategoria = Producto & { categoria: { nombre: string } };

/**
 * Convierte un producto de la base de datos a la forma que recibe el frontend.
 * Decimal -> number, y se omiten los campos internos (busqueda, activo).
 */
export function aProducto(p: ProductoConCategoria) {
  return {
    id: p.id,
    nombre: p.nombre,
    marca: p.marca,
    categoria: p.categoriaId,
    categoriaNombre: p.categoria.nombre,
    precio: Number(p.precio),
    precioOriginal: p.precioOriginal === null ? null : Number(p.precioOriginal),
    descuento: p.descuento,
    imagen: p.imagen,
    imagenes: p.imagenes as Record<string, string>,
    especificaciones: p.especificaciones as Record<string, string>,
    stock: p.stock,
    valoracion: { promedio: Number(p.resenasPromedio), total: p.resenasTotal },
  };
}

export const numeroDePedido = (id: number) => `INV-${String(id).padStart(6, '0')}`;

/** Pedido para su dueño (y para el panel, que añade los datos del cliente). */
export function aPedido(p: PedidoConItems) {
  const total = aCentavos(p.total);
  return {
    id: p.id,
    numero: numeroDePedido(p.id),
    estado: p.estado,
    subtotal: Number(p.subtotal),
    envio: Number(p.envio),
    total: Number(p.total),
    iva: aDolares(ivaIncluido(total)),
    entrega: {
      nombre: p.nombre,
      telefono: p.telefono,
      departamento: p.departamento,
      direccion: p.direccion,
      referencias: p.referencias,
    },
    proveedor: p.proveedor,
    fechas: {
      creado: p.creadoEn,
      expira: p.estado === 'PENDIENTE' ? p.expiraEn : null,
      pagado: p.pagadoEn,
      enviado: p.enviadoEn,
      entregado: p.entregadoEn,
      cancelado: p.canceladoEn,
      reembolsado: p.reembolsadoEn,
    },
    items: p.items.map((it) => ({
      productoId: it.productoId,
      nombre: it.nombre,
      imagen: it.imagen,
      precioUnitario: Number(it.precioUnitario),
      cantidad: it.cantidad,
      subtotal: aDolares(aCentavos(it.precioUnitario) * it.cantidad),
    })),
  };
}
