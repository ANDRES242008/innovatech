export interface Producto {
  id: number;
  nombre: string;
  marca: string | null;
  categoria: string;
  precio: number;
  precioOriginal: number | null;
  imagen: string;
  imagenes: Record<string, string>;
  especificaciones: Record<string, string>;
  stock: number;
  valoracion: { promedio: number; total: number };
}

export interface Categoria {
  id: string;
  nombre: string;
  total: number;
}

export interface Catalogo {
  categorias: Categoria[];
  productos: Producto[];
}

export interface ItemCarrito {
  id: number;
  cantidad: number;
  imagen: string | null;
}

export type Orden = 'relevancia' | 'precio-asc' | 'precio-desc' | 'descuento' | 'nombre';

export interface Filtros {
  consulta: string;
  marcas: string[];
  precioMin: number | null;
  precioMax: number | null;
  soloOfertas: boolean;
}

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  telefono: string | null;
  rol: 'CLIENTE' | 'ADMIN';
}

export interface Direccion {
  id: number;
  etiqueta: string;
  departamento: string;
  direccion: string;
  referencias: string | null;
  predeterminada: boolean;
}

export type EstadoPedido = 'PENDIENTE' | 'PAGADO' | 'ENVIADO' | 'ENTREGADO' | 'CANCELADO';
export type ProveedorPago = 'SIMULADO' | 'STRIPE';

export interface LineaPedido {
  productoId: number;
  nombre: string;
  imagen: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
}

/** Las fechas llegan como texto ISO: JSON no tiene tipo fecha. */
export interface Pedido {
  id: number;
  numero: string;
  estado: EstadoPedido;
  subtotal: number;
  envio: number;
  total: number;
  iva: number;
  entrega: {
    nombre: string;
    telefono: string;
    departamento: string;
    direccion: string;
    referencias: string | null;
  };
  proveedor: ProveedorPago;
  fechas: {
    creado: string;
    expira: string | null;
    pagado: string | null;
    enviado: string | null;
    entregado: string | null;
    cancelado: string | null;
    reembolsado: string | null;
  };
  items: LineaPedido[];
}

export interface PedidoAdmin extends Pedido {
  cliente: { nombre: string; correo: string };
  siguientes: EstadoPedido[];
}

export interface ProductoAdmin extends Producto {
  activo: boolean;
}

/** Respuesta paginada de la API. */
export interface Pagina<T> {
  datos: T[];
  total: number;
  pagina: number;
  paginas: number;
}

export interface InfoEnvios {
  tarifas: { departamento: string; costo: number }[];
  gratisDesde: number;
  tasaIva: number;
  proveedorPago: ProveedorPago;
}
