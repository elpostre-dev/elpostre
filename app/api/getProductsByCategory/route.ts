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
        const categoryId = searchParams.get('categoryId');
        const slug = searchParams.get('slug');

        if (!categoryId && !slug) {
            return NextResponse.json({ error: 'categoryId or slug is required' }, { status: 400 });
        }

        let numericCategoryId: number | null = null;
        if (categoryId) {
            const parsedCategoryId = Number(categoryId);
            if (!Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
                return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
            }
            numericCategoryId = parsedCategoryId;
        }

        const category = await prisma.categorias.findFirst({
            where: numericCategoryId
                ? { id: numericCategoryId, visible: true }
                : { slug: String(slug), visible: true },
            select: { id: true, nombre: true, slug: true },
        });
        if (!category) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        const productos = await prisma.productos.findMany({
            where: { categoria_id: category.id, activo: true },
            include: {
                variaciones: {
                    orderBy: { id: 'asc' },
                },
            },
            orderBy: [{ orden_categoria: 'asc' }, { id: 'asc' }],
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

        if (slug) {
            return NextResponse.json({
                category,
                products,
            });
        }

        return NextResponse.json(products);
    } catch (error) {
        console.error('Error fetching products by category:', error);
        return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
    }
}
