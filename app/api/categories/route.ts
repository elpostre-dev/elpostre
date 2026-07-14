import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, requireAdminSession } from "@/lib/auth";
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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeHidden = searchParams.get("includeHidden") === "true";

    if (includeHidden) {
      const session = await getServerSession(authOptions);
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const categories = await prisma.categorias.findMany({
      where: includeHidden ? undefined : { visible: true },
      orderBy: [{ orden: "asc" }, { id: "asc" }],
      include: {
        _count: {
          select: { productos: true },
        },
      },
    });

    return NextResponse.json(
      categories.map((category) => ({
        id: category.id,
        nombre: category.nombre,
        descripcion: category.descripcion,
        slug: category.slug,
        imagen_url: category.imagen_url,
        orden: category.orden,
        visible: category.visible,
        productCount: category._count.productos,
      }))
    );
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const unauthorized = await requireAdminSession();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    const nombre = String(body.nombre ?? "").trim();
    const descripcion = String(body.descripcion ?? "").trim();
    const slugInput = String(body.slug ?? "").trim();
    const imagenUrl = body.imagen_url ? String(body.imagen_url).trim() : null;
    const ordenRaw = Number.parseInt(String(body.orden ?? ""), 10);
    const visible = body.visible !== false;

    if (!nombre || !descripcion) {
      return NextResponse.json({ error: "nombre and descripcion are required" }, { status: 400 });
    }

    const slug = toSlug(slugInput || nombre);
    if (!slug) {
      return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }

    const existingCategories = await prisma.categorias.findMany({
      orderBy: [{ orden: "asc" }, { id: "asc" }],
      select: { id: true, orden: true },
    });
    const maxAllowedOrder = existingCategories.length + 1;
    if (!Number.isInteger(ordenRaw) || ordenRaw < 1 || ordenRaw > maxAllowedOrder) {
      return NextResponse.json(
        { error: `orden must be between 1 and ${maxAllowedOrder}` },
        { status: 400 }
      );
    }
    const orden = ordenRaw;

    const exists = await prisma.categorias.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const normalizedList = [...existingCategories];
      normalizedList.splice(orden - 1, 0, { id: -1, orden });

      for (let index = 0; index < normalizedList.length; index += 1) {
        const category = normalizedList[index];
        if (category.id === -1) continue;
        await tx.categorias.update({
          where: { id: category.id },
          data: { orden: index + 1, updated_at: new Date() },
        });
      }

      return tx.categorias.create({
        data: {
          nombre,
          descripcion,
          slug,
          imagen_url: imagenUrl,
          orden,
          visible,
        },
      });
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
