import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Direction = "up" | "down";

export async function PUT(req: NextRequest) {
  const unauthorized = await requireAdminSession();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const categoryId = Number.parseInt(String(body.categoryId ?? ""), 10);
    const productId = Number.parseInt(String(body.productId ?? ""), 10);
    const direction = String(body.direction ?? "") as Direction;

    if (!Number.isInteger(categoryId) || categoryId <= 0 || !Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid categoryId or productId" }, { status: 400 });
    }
    if (direction !== "up" && direction !== "down") {
      return NextResponse.json({ error: "direction must be up or down" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const products = await tx.productos.findMany({
        where: { categoria_id: categoryId },
        orderBy: [{ orden_categoria: "asc" }, { id: "asc" }],
        select: { id: true },
      });

      const index = products.findIndex((product) => product.id === productId);
      if (index === -1) {
        throw new Error("PRODUCT_NOT_IN_CATEGORY");
      }

      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= products.length) {
        return;
      }

      const ids = products.map((product) => product.id);
      [ids[index], ids[targetIndex]] = [ids[targetIndex], ids[index]];

      for (let order = 0; order < ids.length; order += 1) {
        await tx.productos.update({
          where: { id: ids[order] },
          data: { orden_categoria: order + 1 },
        });
      }
    });

    return NextResponse.json({ message: "Product reordered" });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_IN_CATEGORY") {
      return NextResponse.json({ error: "Product not found in category" }, { status: 404 });
    }
    console.error("Error reordering products:", error);
    return NextResponse.json({ error: "Failed to reorder products" }, { status: 500 });
  }
}
