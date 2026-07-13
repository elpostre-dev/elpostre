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

export async function PUT(req: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const product: Product = await req.json();

        if (!product || !product.id) {
            return NextResponse.json({ error: 'Invalid product data' }, { status: 400 });
        }

        // check the images 'product.fotos' and upload them to a cloud storage service if needed, or delete them if needed
        console.log('Product data:', product.fotos);

        await prisma.$transaction(async (tx) => {
            await tx.productos.update({
                where: { id: product.id },
                data: {
                    nombre: product.nombre,
                    descripcion: product.descripcion,
                    categoria_id: product.categoria_id,
                    categoria_nombre: product.categoria_nombre,
                    fotos: product.fotos ?? [],
                    temporada: product.temporada,
                    activo: product.activo,
                    en_venta: product.en_venta,
                },
            });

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
        console.error('Error updating product:', error);
        return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
    }
}
