'use client'

import { useEffect, useState } from "react";
import NavBar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import PageHeader from "@/components/site/PageHeader";
import StatusMessage from "@/components/site/StatusMessage";
import { ProductGrid, ProductGridSkeleton } from "@/components/site/ProductGrid";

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

type CategoryResponse = {
  category: {
    id: number;
    nombre: string;
    slug: string;
  };
  products: Product[];
};

type LoadState = "loading" | "ready" | "not-found" | "error";

/** Groups products by `temporada` (Navidad, San Valentín…) in the order they appear. */
function groupBySeason(products: Product[]) {
  const groups: { name: string; products: Product[] }[] = [];
  for (const p of products) {
    const name = p.temporada?.trim() || "Más productos";
    let group = groups.find((g) => g.name === name);
    if (!group) {
      group = { name, products: [] };
      groups.push(group);
    }
    group.products.push(p);
  }
  return groups;
}

/**
 * Pass `slug` for /productos/categoria/[slug]. The legacy category routes
 * (/productos/pasteles, /productos/individuales…) pass a stable `categoryId`
 * instead, because slugs are editable in the admin and differ between
 * databases (e.g. "copitas" vs "individuales").
 */
type CategoryProductsContentProps =
  | { slug: string; categoryId?: never; fallbackTitle?: string }
  | { categoryId: number; slug?: never; fallbackTitle: string };

export default function CategoryProductsContent({ slug, categoryId, fallbackTitle }: CategoryProductsContentProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryName, setCategoryName] = useState<string>("");
  const [state, setState] = useState<LoadState>("loading");

  useEffect(() => {
    const fetchProducts = async () => {
      setState("loading");
      try {
        const query = categoryId != null
          ? `categoryId=${categoryId}`
          : `slug=${encodeURIComponent(slug ?? "")}`;
        const res = await fetch(`/api/getProductsByCategory?${query}`);
        if (res.status === 404) {
          setState("not-found");
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to fetch products for category ${query}`);
        }

        // Slug lookups return { category, products }; categoryId lookups return the bare product list.
        const data: CategoryResponse | Product[] = await res.json();
        if (Array.isArray(data)) {
          setCategoryName(fallbackTitle ?? "");
          setProducts(data);
        } else {
          setCategoryName(data.category.nombre);
          setProducts(data.products);
        }
        setState("ready");
      } catch (error) {
        console.error("Error fetching products by category:", error);
        setState("error");
      }
    };

    fetchProducts();
  }, [slug, categoryId, fallbackTitle]);

  const title =
    categoryName ||
    fallbackTitle ||
    (slug ?? "").replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  const crumbs = [
    { label: "Inicio", href: "/" },
    { label: "Productos", href: "/#productos" },
    { label: title },
  ];

  const hasSeasons = products.some((p) => p.temporada);
  const groups = hasSeasons ? groupBySeason(products) : [];

  return (
    <main className="flex min-h-screen flex-col bg-white">
      <NavBar />

      {state === "not-found" ? (
        <StatusMessage
          eyebrow="Categoría no encontrada"
          title="No encontramos esta categoría"
          message="Puede que ya no esté disponible. Explora el resto de nuestros productos."
          primary={{ label: "Ver productos", href: "/#productos" }}
        />
      ) : state === "error" ? (
        <StatusMessage
          title="No pudimos cargar los productos"
          message="Revisa tu conexión e intenta de nuevo en un momento."
          primary={{ label: "Ver todas las categorías", href: "/#productos" }}
        />
      ) : (
        <>
          <PageHeader title={title} crumbs={crumbs} />

          <div className="pb-16 pt-6 sm:pt-8">
            {state === "loading" ? (
              <ProductGridSkeleton />
            ) : products.length === 0 ? (
              <p className="px-4 py-16 text-center text-gray-500">
                Por ahora no hay productos en esta categoría. ¡Vuelve pronto!
              </p>
            ) : hasSeasons ? (
              <div className="space-y-12">
                {groups.map((group) => (
                  <section key={group.name} aria-labelledby={`season-${group.name}`}>
                    <h2
                      id={`season-${group.name}`}
                      className="mx-auto mb-5 max-w-[1200px] px-4 font-poppins text-xl font-bold tracking-[-0.04em] text-gray-900 sm:px-6 sm:text-2xl"
                    >
                      {group.name}
                    </h2>
                    <ProductGrid>
                      {group.products.map((producto) => (
                        <ProductCard key={producto.id} producto={producto} />
                      ))}
                    </ProductGrid>
                  </section>
                ))}
              </div>
            ) : (
              <ProductGrid>
                {products.map((producto) => (
                  <ProductCard key={producto.id} producto={producto} />
                ))}
              </ProductGrid>
            )}
          </div>
        </>
      )}

      <Footer />
    </main>
  );
}
