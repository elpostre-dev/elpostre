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
    orden_categoria?: number;
    categoria_nombre: string;
    fotos: string[];
    temporada: string | null;
    activo: boolean;
    en_venta: boolean;
    variaciones: ProductVariation[];
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function PUT(req: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const product: Product = await req.json();

        if (!product || !product.id) {
            return NextResponse.json({ error: 'Invalid product data' }, { status: 400 });
        }

        const category = await prisma.categorias.findUnique({
            where: { id: product.categoria_id },
            select: { id: true, nombre: true },
        });
        if (!category) {
            return NextResponse.json({ error: 'Category not found' }, { status: 404 });
        }

        await prisma.$transaction(async (tx) => {
            const currentProduct = await tx.productos.findUnique({
                where: { id: product.id },
                select: { id: true, categoria_id: true },
            });
            if (!currentProduct) {
                throw new Error("PRODUCT_NOT_FOUND");
            }

            await tx.productos.update({
                where: { id: product.id },
                data: {
                    nombre: product.nombre,
                    descripcion: product.descripcion,
                    categoria_id: category.id,
                    categoria_nombre: category.nombre,
                    fotos: product.fotos ?? [],
                    temporada: product.temporada,
                    activo: product.activo,
                    en_venta: product.en_venta,
                },
            });

            if (currentProduct.categoria_id !== category.id) {
                const oldCategoryProducts = await tx.productos.findMany({
                    where: {
                        categoria_id: currentProduct.categoria_id,
                        id: { not: product.id },
                    },
                    orderBy: [{ orden_categoria: "asc" }, { id: "asc" }],
                    select: { id: true },
                });

                for (let index = 0; index < oldCategoryProducts.length; index += 1) {
                    await tx.productos.update({
                        where: { id: oldCategoryProducts[index].id },
                        data: { orden_categoria: index + 1 },
                    });
                }
            }

            const targetCategoryProducts = await tx.productos.findMany({
                where: { categoria_id: category.id },
                orderBy: [{ orden_categoria: "asc" }, { id: "asc" }],
                select: { id: true },
            });
            const targetIdsWithoutCurrent = targetCategoryProducts
                .map((targetProduct) => targetProduct.id)
                .filter((id) => id !== product.id);
            const requestedOrder = Number.isInteger(product.orden_categoria)
                ? Number(product.orden_categoria)
                : targetIdsWithoutCurrent.length + 1;
            const targetOrder = Math.max(1, Math.min(targetIdsWithoutCurrent.length + 1, requestedOrder));
            targetIdsWithoutCurrent.splice(targetOrder - 1, 0, product.id);

            for (let index = 0; index < targetIdsWithoutCurrent.length; index += 1) {
                await tx.productos.update({
                    where: { id: targetIdsWithoutCurrent[index] },
                    data: { orden_categoria: index + 1 },
                });
            }

            const existingVariations = await tx.variaciones.findMany({
                where: { producto_id: product.id },
                select: { id: true },
            });
            const existingVariationIds = existingVariations.map((variation) => variation.id);

            const updatedVariationIds = product.variaciones
                .map((variation) => variation.id)
                .filter((id) => id > 0);
            const variationsToDelete = existingVariationIds.filter((id) => !updatedVariationIds.includes(id));

            if (variationsToDelete.length > 0) {
                await tx.variaciones.deleteMany({
                    where: { id: { in: variationsToDelete } },
                });
            }

            for (const variation of product.variaciones) {
                if (variation.id < 0) {
                    await tx.variaciones.create({
                        data: {
                            producto_id: product.id,
                            tamanio: variation.tamanio,
                            precio: variation.precio,
                            personas: variation.personas,
                        },
                    });
                } else {
                    await tx.variaciones.update({
                        where: { id: variation.id },
                        data: {
                            tamanio: variation.tamanio,
                            precio: variation.precio,
                            personas: variation.personas,
                        },
                    });
                }
            }
        });

        return NextResponse.json({ message: 'Product updated successfully' });
    } catch (error) {
        if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }
        console.error('Error updating product:', error);
        return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
    }
}
