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
}

export interface Categoria {
  id: string;
  nombre: string;
  total: number;
}

export interface Catalogo {
  version: number;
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
