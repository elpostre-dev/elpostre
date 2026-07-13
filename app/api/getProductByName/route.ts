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
        const productName = searchParams.get('productName');

        if (!productName) {
            return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
        }

        const product = await prisma.productos.findFirst({
            where: { nombre: productName },
            include: {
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

        return NextResponse.json(responseProduct);
    } catch (error) {
        console.error('Error fetching product by name:', error);
        return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
    }
}