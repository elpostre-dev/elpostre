import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function toSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseId(rawId: string) {
  const id = Number.parseInt(rawId, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const unauthorized = await requireAdminSession();
  if (unauthorized) return unauthorized;

  const categoryId = parseId(params.id);
  if (!categoryId) {
    return NextResponse.json({ error: "Invalid category id" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const nombre = String(body.nombre ?? "").trim();
    const descripcion = String(body.descripcion ?? "").trim();
    const slugInput = String(body.slug ?? "").trim();
    const slug = toSlug(slugInput || nombre);
    const imagenUrl = body.imagen_url ? String(body.imagen_url).trim() : null;
    const ordenRaw = Number.parseInt(String(body.orden ?? ""), 10);
    const visible = body.visible !== false;

    if (!nombre || !descripcion || !slug) {
      return NextResponse.json({ error: "nombre, descripcion and slug are required" }, { status: 400 });
    }

    const current = await prisma.categorias.findUnique({ where: { id: categoryId } });
    if (!current) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const slugConflict = await prisma.categorias.findFirst({
      where: { slug, id: { not: categoryId } },
      select: { id: true },
    });
    if (slugConflict) {
      return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    }

    const categories = await prisma.categorias.findMany({
      orderBy: [{ orden: "asc" }, { id: "asc" }],
      select: { id: true, orden: true },
    });
    const totalCategories = categories.length;
    const maxOrder = Math.max(1, totalCategories);
    if (!Number.isInteger(ordenRaw) || ordenRaw < 1 || ordenRaw > maxOrder) {
      return NextResponse.json(
        { error: `orden must be between 1 and ${maxOrder}` },
        { status: 400 }
      );
    }

    const normalizedList = categories.filter((category) => category.id !== categoryId);
    const targetIndex = Math.min(maxOrder - 1, Math.max(0, ordenRaw - 1));
    normalizedList.splice(targetIndex, 0, { id: categoryId, orden: ordenRaw });

    const updated = await prisma.$transaction(async (tx) => {
      for (let index = 0; index < normalizedList.length; index += 1) {
        const category = normalizedList[index];
        await tx.categorias.update({
          where: { id: category.id },
          data: { orden: index + 1, updated_at: new Date() },
        });
      }

      const updatedCategory = await tx.categorias.update({
        where: { id: categoryId },
        data: {
          nombre,
          descripcion,
          slug,
          imagen_url: imagenUrl,
          visible,
          updated_at: new Date(),
        },
      });

      if (current.nombre !== nombre) {
        await tx.productos.updateMany({
          where: { categoria_id: categoryId },
          data: { categoria_nombre: nombre },
        });
      }

      return updatedCategory;
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating category:", error);
    return NextResponse.json({ error: "Failed to update category" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  return NextResponse.json(
    { error: "Category deletion is disabled. Use visible=false (hide) instead." },
    { status: 405 }
  );
}
