import { NextRequest, NextResponse } from 'next/server';
import type { Prisma } from "@prisma/client";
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
    orden_categoria: number;
    categoria_nombre: string;
    fotos: string[];
    temporada: string | null;
    activo: boolean;
    en_venta: boolean;
    categoria_slug?: string;
    variaciones: ProductVariation[];
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type ProductCreatePayload = {
    nombre: string;
    descripcion: string;
    categoria_id: number;
    orden_categoria?: number;
    fotos?: string[];
    temporada?: string | null;
    activo?: boolean;
    en_venta?: boolean;
    variaciones: Array<{
        tamanio: string;
        precio: number;
        personas: string;
    }>;
};

type ProductWithRelations = Prisma.productosGetPayload<{
    include: {
        categorias: true;
        variaciones: true;
    };
}>;

function mapProduct(product: ProductWithRelations): Product {
    return {
        id: product.id,
        nombre: product.nombre,
        descripcion: product.descripcion,
        categoria_id: product.categoria_id,
        orden_categoria: product.orden_categoria,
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
}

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
                categorias: true,
                variaciones: {
                    orderBy: { id: 'asc' },
                },
            },
            orderBy: categoryId !== undefined
                ? [{ orden_categoria: 'asc' }, { id: 'asc' }]
                : [{ categoria_id: 'asc' }, { orden_categoria: 'asc' }, { id: 'asc' }],
        });

        const products: Product[] = productos.map((product) => mapProduct(product));

        return NextResponse.json(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        return NextResponse.json({ error: 'Error fetching products' }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const payload: ProductCreatePayload = await req.json();

        if (!payload?.nombre?.trim() || !payload?.descripcion?.trim()) {
            return NextResponse.json({ error: 'nombre and descripcion are required' }, { status: 400 });
        }
        if (!Number.isInteger(payload.categoria_id) || payload.categoria_id <= 0) {
            return NextResponse.json({ error: 'Invalid categoria_id' }, { status: 400 });
        }
        if (!Array.isArray(payload.variaciones) || payload.variaciones.length === 0) {
            return NextResponse.json({ error: 'At least one variacion is required' }, { status: 400 });
        }

        const category = await prisma.categorias.findUnique({
            where: { id: payload.categoria_id },
            select: { id: true, nombre: true },
        });

        if (!category) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        const invalidVariation = payload.variaciones.some(
            (variation) =>
                !variation.tamanio?.trim() ||
                !variation.personas?.trim() ||
                !Number.isFinite(Number(variation.precio))
        );
        if (invalidVariation) {
            return NextResponse.json({ error: 'Invalid variation data' }, { status: 400 });
        }

        const created = await prisma.$transaction(async (tx) => {
            const existingInCategory = await tx.productos.findMany({
                where: { categoria_id: category.id },
                orderBy: [{ orden_categoria: 'asc' }, { id: 'asc' }],
                select: { id: true },
            });

            const requestedOrder = Number.isInteger(payload.orden_categoria)
                ? Number(payload.orden_categoria)
                : existingInCategory.length + 1;
            const maxOrder = existingInCategory.length + 1;
            if (requestedOrder < 1 || requestedOrder > maxOrder) {
                throw new Error(`ORDER_OUT_OF_RANGE:${maxOrder}`);
            }
            const targetOrder = requestedOrder;

            for (let index = targetOrder - 1; index < existingInCategory.length; index += 1) {
                const productToShift = existingInCategory[index];
                await tx.productos.update({
                    where: { id: productToShift.id },
                    data: { orden_categoria: index + 2 },
                });
            }

            const createdProduct = await tx.productos.create({
                data: {
                    nombre: payload.nombre.trim(),
                    descripcion: payload.descripcion.trim(),
                    categoria_id: category.id,
                    orden_categoria: targetOrder,
                    categoria_nombre: category.nombre,
                    fotos: Array.isArray(payload.fotos) ? payload.fotos : [],
                    temporada: payload.temporada ?? null,
                    activo: payload.activo ?? true,
                    en_venta: payload.en_venta ?? true,
                },
            });

            await tx.variaciones.createMany({
                data: payload.variaciones.map((variation) => ({
                    producto_id: createdProduct.id,
                    tamanio: variation.tamanio.trim(),
                    personas: variation.personas.trim(),
                    precio: Number(variation.precio),
                })),
            });

            return tx.productos.findUniqueOrThrow({
                where: { id: createdProduct.id },
                include: {
                    categorias: true,
                    variaciones: { orderBy: { id: "asc" } },
                },
            });
        });

        return NextResponse.json(mapProduct(created), { status: 201 });
    } catch (error) {
        if (error instanceof Error && error.message.startsWith("ORDER_OUT_OF_RANGE:")) {
            const maxOrder = error.message.split(":")[1] ?? "1";
            return NextResponse.json(
                { error: `orden_categoria must be between 1 and ${maxOrder}` },
                { status: 400 }
            );
        }
        console.error('Error creating product:', error);
        return NextResponse.json({ error: 'Error creating product' }, { status: 500 });
    }
}
