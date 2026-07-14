import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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
    categoria_slug: string;
    fotos: string[];
    temporada: string | null;
    activo: boolean;
    en_venta: boolean;
    variaciones: ProductVariation[];
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const productId = searchParams.get('productId');

        if (!productId) {
            return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
        }
        const numericProductId = Number(productId);
        if (!Number.isInteger(numericProductId) || numericProductId <= 0) {
            return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
        }

        const product = await prisma.productos.findUnique({
            where: { id: numericProductId },
            include: {
                categorias: {
                    select: { slug: true },
                },
                variaciones: {
                    orderBy: { id: 'asc' },
                },
            },
        });

        if (!product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        const responseProduct: Product = {
            id: product.id,
            nombre: product.nombre,
            descripcion: product.descripcion,
            categoria_id: product.categoria_id,
            categoria_nombre: product.categoria_nombre,
            categoria_slug: product.categorias.slug,
            fotos: product.fotos ?? [],
            temporada: product.temporada,
            activo: product.activo ?? true,
            en_venta: product.en_venta,
            variaciones: product.variaciones.map((variation) => ({
                id: variation.id,
                producto_id: variation.producto_id,
                tamanio: variation.tamanio,
                precio: Number(variation.precio),
                personas: variation.personas,
            })),
        };

        return NextResponse.json(responseProduct, {
            headers: {
                'Cache-Control': 'private, no-store, max-age=0',
            },
        });
    } catch (error) {
        console.error('Error fetching product with ID:', error);
        return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
    }
}
