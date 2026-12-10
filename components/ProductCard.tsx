import React from 'react';
import Link from 'next/link';
import PublicImage from './PublicImage';
import { cardInteractive } from '@/lib/ui';
import { formatCurrencyShort } from '@/lib/utils';

interface ProductVariation {
    id: number;
    producto_id: number;
    tamanio: string;
    precio: number;
    personas: string;
}

interface Product {
    id: number;
    nombre: string;
    descripcion: string;
    categoria_id: number;
    categoria_nombre: string;
    fotos: string[];
    temporada: string | null;
    activo: boolean;
    en_venta: boolean;
    variaciones: ProductVariation[];
}

interface ProductCardProps {
    producto: Product;
}

/** Storefront tile — same card language as the landing's Christmas bestsellers. */
const ProductCard: React.FC<ProductCardProps> = ({ producto }) => {
    const prices = producto.variaciones.map((v) => Number(v.precio)).filter((p) => p > 0);
    const fromPrice = prices.length ? Math.min(...prices) : null;
    const sizes = producto.variaciones.length;

    return (
        <Link href={`/productos/${producto.id}`} className={`${cardInteractive} flex h-full w-full flex-col p-3 sm:p-[14px]`}>
            <div className="relative aspect-square w-full overflow-hidden rounded-[8px] bg-gray-100">
                <PublicImage
                    src={producto.fotos[0] || "/placeholder.svg"}
                    alt={producto.nombre}
                    fill
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
                    // Keep optimization enabled on storefront cards so Vercel CDN caches resized variants
                    // and the browser avoids downloading full-size originals from Supabase.
                    sizes="(min-width: 1280px) 256px, (min-width: 768px) 30vw, 50vw"
                />
                {!producto.en_venta && (
                    <span className="absolute left-2 top-2 z-[2] rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-gray-700 shadow-sm backdrop-blur">
                        Solo en tienda
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col px-0.5 pt-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-gray-400">{producto.categoria_nombre}</p>
                <h3 className="mt-0.5 font-poppins text-[15px] font-semibold leading-snug tracking-[-0.02em] text-gray-900 sm:text-base">
                    {producto.nombre}
                </h3>
                <div className="flex-1" />
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    {fromPrice !== null ? (
                        <p className="font-poppins text-sm font-semibold tabular-nums text-mainRojo-200">
                            <span className="font-normal text-gray-500">Desde </span>
                            {formatCurrencyShort(fromPrice)}
                        </p>
                    ) : <span />}
                    {sizes > 0 && (
                        <span className="text-xs text-gray-500">
                            {sizes} {sizes > 1 ? "tamaños" : "tamaño"}
                        </span>
                    )}
                </div>
            </div>
        </Link>
    )
}

export default ProductCard;
