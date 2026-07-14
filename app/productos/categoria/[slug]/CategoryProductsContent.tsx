'use client'

import { useEffect, useState } from "react";
import Link from "next/link";
import NavBar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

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
  temporada: string;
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

export default function CategoryProductsContent({ slug }: { slug: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryName, setCategoryName] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`/api/getProductsByCategory?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) {
          throw new Error(`Failed to fetch products for category slug ${slug}`);
        }

        const data: CategoryResponse = await res.json();
        setCategoryName(data.category.nombre);
        setProducts(data.products);
      } catch (error) {
        console.error("Error fetching products by category slug:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [slug]);

  return (
    <main className="flex min-h-screen flex-col">
      <NavBar />

      <div className="px-10 py-5 bg-red-50">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Inicio</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/#productos">Productos</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{categoryName || "Categoría"}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <section>
        <div className="mx-auto max-w-2xl text-center py-10">
          <p className="mt-2 text-3xl font-bold tracking-tight text-mainRojo-100 sm:text-4xl">
            {categoryName || "Categoría"}
          </p>
          <hr className="bg-mainRojo-100 h-1 mt-5 mx-auto" style={{ width: "10%" }} />
        </div>
      </section>

      {loading ? (
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-mainRojo-100" />
        </div>
      ) : (
        <section className="w-fit mx-auto grid grid-cols-1 xl:grid-cols-4 lg:grid-cols-3 md:grid-cols-2 justify-items-center justify-center gap-y-10 gap-x-12 mt-4 mb-14">
          {products.map((producto) => (
            <ProductCard key={producto.id} producto={producto} />
          ))}
        </section>
      )}

      <Footer />
    </main>
  );
}
