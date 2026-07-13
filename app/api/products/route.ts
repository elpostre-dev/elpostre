import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const { searchParams } = new URL(req.url);
        const categoryIdParam = searchParams.get('categoryId');

        let categoryId: number | undefined;
        if (categoryIdParam !== null && categoryIdParam !== '') {
            const parsed = Number.parseInt(categoryIdParam, 10);
            if (!Number.isFinite(parsed) || parsed <= 0) {
                return NextResponse.json({ error: 'Invalid categoryId' }, { status: 400 });
            }
            categoryId = parsed;
        }

        const productos = await prisma.productos.findMany({
            where: categoryId !== undefined ? { categoria_id: categoryId } : undefined,
            include: {
                variaciones: {
                    orderBy: { id: 'asc' },
                },
            },
            orderBy: categoryId !== undefined
                ? { id: 'asc' }
                : [{ categoria_id: 'asc' }, { id: 'asc' }],
        });

        const products: Product[] = productos.map((product) => ({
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
        }));

        return NextResponse.json(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        return NextResponse.json({ error: 'Error fetching products' }, { status: 500 });
    }
}
