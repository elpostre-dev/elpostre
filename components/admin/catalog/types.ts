export interface ProductVariation {
  id: number;
  producto_id: number;
  tamanio: string;
  precio: number;
  personas: string;
}

export interface Product {
  id: number;
  nombre: string;
  descripcion: string;
  categoria_id: number;
  orden_categoria: number;
  categoria_nombre: string;
  categoria_slug?: string;
  fotos: string[];
  temporada: string | null;
  activo: boolean;
  en_venta: boolean;
  variaciones: ProductVariation[];
}

export interface Category {
  id: number;
  nombre: string;
  descripcion: string;
  slug: string;
  imagen_url: string | null;
  orden: number;
  visible: boolean;
  productCount: number;
}
