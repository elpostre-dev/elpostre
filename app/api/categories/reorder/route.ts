import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ReorderInput = {
  id: number;
  orden: number;
};

export async function PUT(req: NextRequest) {
  const unauthorized = await requireAdminSession();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const items: ReorderInput[] = Array.isArray(body?.items) ? body.items : [];

    if (items.length === 0) {
      return NextResponse.json({ error: "items array is required" }, { status: 400 });
    }

    const invalid = items.some(
      (item) =>
        !Number.isInteger(item.id) ||
        item.id <= 0 ||
        !Number.isInteger(item.orden)
    );
    if (invalid) {
      return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
    }

    await prisma.$transaction(
      items.map((item) =>
        prisma.categorias.update({
          where: { id: item.id },
          data: { orden: item.orden, updated_at: new Date() },
        })
      )
    );

    return NextResponse.json({ message: "Categories reordered" });
  } catch (error) {
    console.error("Error reordering categories:", error);
    return NextResponse.json({ error: "Failed to reorder categories" }, { status: 500 });
  }
}
