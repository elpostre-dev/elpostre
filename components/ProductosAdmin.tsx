import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Edit2, Plus } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CategoryEditDialog from "@/components/admin/catalog/CategoryEditDialog";
import ProductDialog from "@/components/admin/catalog/ProductDialog";
import ProductosAdminItem from "./ProductosAdminItem";
import { useCategories } from "@/components/admin/catalog/useCategories";
import type { Category, Product } from "@/components/admin/catalog/types";

export default function ProductosAdmin() {
  const { categories, loading, error, refreshCategories } = useCategories();
  const [openCategory, setOpenCategory] = useState<string>("");
  const [productsByCategory, setProductsByCategory] = useState<Record<number, Product[]>>({});
  const [loadingByCategory, setLoadingByCategory] = useState<Record<number, boolean>>({});
  const [errorByCategory, setErrorByCategory] = useState<Record<number, string | null>>({});
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [isCreateCategoryDialogOpen, setIsCreateCategoryDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditProductDialogOpen, setIsEditProductDialogOpen] = useState(false);
  const [isCreateProductDialogOpen, setIsCreateProductDialogOpen] = useState(false);

  const fetchProductsForCategory = async (categoryId: number, force = false) => {
    if (!force && (productsByCategory[categoryId] || loadingByCategory[categoryId])) return;
    setLoadingByCategory((prev) => ({ ...prev, [categoryId]: true }));
    setErrorByCategory((prev) => ({ ...prev, [categoryId]: null }));
    try {
      const response = await fetch(`/api/products?categoryId=${categoryId}`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Failed to load category products");
      }
      const products: Product[] = await response.json();
      setProductsByCategory((prev) => ({ ...prev, [categoryId]: products }));
    } catch (err) {
      console.error("Error fetching category products:", err);
      setErrorByCategory((prev) => ({ ...prev, [categoryId]: "No se pudieron cargar los productos." }));
    } finally {
      setLoadingByCategory((prev) => ({ ...prev, [categoryId]: false }));
    }
  };

  useEffect(() => {
    if (!openCategory) return;
    const categoryId = Number.parseInt(openCategory, 10);
    if (!Number.isFinite(categoryId)) return;
    fetchProductsForCategory(categoryId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCategory]);

  const moveCategory = async (category: Category, direction: "up" | "down") => {
    const ordered = [...categories].sort((a, b) => a.orden - b.orden);
    const index = ordered.findIndex((item) => item.id === category.id);
    if (index < 0) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= ordered.length) return;

    const target = ordered[targetIndex];
    const payload = [
      { id: category.id, orden: target.orden },
      { id: target.id, orden: category.orden },
    ];

    try {
      const response = await fetch("/api/categories/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: payload }),
      });
      if (!response.ok) throw new Error("Failed to reorder categories");
      await refreshCategories();
    } catch (err) {
      console.error("Error reordering categories:", err);
    }
  };

  const openEditCategoryDialog = (category: Category) => {
    setEditingCategory(category);
    setIsCategoryDialogOpen(true);
  };

  const openEditProductDialog = (product: Product) => {
    setEditingProduct(product);
    setIsEditProductDialogOpen(true);
  };

  const moveProductInCategory = async (categoryId: number, productId: number, direction: "up" | "down") => {
    try {
      const response = await fetch("/api/products/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, productId, direction }),
      });
      if (!response.ok) {
        throw new Error("Failed to reorder product");
      }
      await fetchProductsForCategory(categoryId, true);
    } catch (error) {
      console.error("Error reordering product:", error);
    }
  };

  const handleProductSaved = async () => {
    await refreshCategories();
    if (openCategory) {
      const categoryId = Number.parseInt(openCategory, 10);
      if (Number.isFinite(categoryId)) {
        await fetchProductsForCategory(categoryId, true);
      }
    }
    if (editingProduct && editingProduct.categoria_id !== Number.parseInt(openCategory, 10)) {
      await fetchProductsForCategory(editingProduct.categoria_id, true);
    }
    setEditingProduct(null);
  };

  return (
    <div className="container py-8 mb-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-3xl md:text-4xl font-semibold">Productos y categorías</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsCreateCategoryDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva categoría
          </Button>
          <Button onClick={() => setIsCreateProductDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nuevo producto
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="rounded border bg-white p-6 text-sm text-gray-500">Cargando categorías...</div>
      ) : error ? (
        <div className="rounded border bg-white p-6 text-sm text-red-600">{error}</div>
      ) : (
        <Accordion
          type="single"
          collapsible
          className="w-full space-y-2"
          value={openCategory}
          onValueChange={setOpenCategory}
        >
          {categories.map((category) => {
            const products = productsByCategory[category.id] ?? [];
            const isLoadingProducts = loadingByCategory[category.id];
            const categoryError = errorByCategory[category.id];
            return (
              <AccordionItem value={String(category.id)} key={category.id} className="border-none">
                <AccordionTrigger className="rounded-xl border border-gray-300 bg-white px-4 py-4 text-left shadow-sm data-[state=open]:rounded-b-none">
                  <div className="flex w-full flex-wrap items-center justify-between gap-3 pr-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">#{category.orden}</Badge>
                      <span className="font-semibold">{category.nombre}</span>
                      <Badge className={category.visible ? "bg-green-500" : "bg-gray-500"}>
                        {category.visible ? "Visible" : "Oculta"}
                      </Badge>
                      <Badge variant="outline">{category.productCount} productos</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          moveCategory(category, "up");
                        }}
                        aria-label={`Subir categoría ${category.nombre}`}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          moveCategory(category, "down");
                        }}
                        aria-label={`Bajar categoría ${category.nombre}`}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          openEditCategoryDialog(category);
                        }}
                      >
                        <Edit2 className="mr-1 h-4 w-4" />
                        Editar
                      </Button>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="rounded-b-xl border border-t-0 border-gray-300 bg-white px-2 pb-2">
                  {isLoadingProducts ? (
                    <div className="p-4 text-sm text-gray-500">Cargando productos...</div>
                  ) : categoryError ? (
                    <div className="p-4 text-sm text-red-600">{categoryError}</div>
                  ) : products.length === 0 ? (
                    <div className="p-4 text-sm text-gray-500">No hay productos en esta categoría.</div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Producto</TableHead>
                            <TableHead>Orden</TableHead>
                            <TableHead>Categoría</TableHead>
                            <TableHead>Variaciones</TableHead>
                            <TableHead>Visible</TableHead>
                            <TableHead>Venta</TableHead>
                            <TableHead>Temporada</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {products.map((product, index) => (
                            <ProductosAdminItem
                              key={product.id}
                              product={product}
                              canMoveUp={index > 0}
                              canMoveDown={index < products.length - 1}
                              onMoveUp={() => moveProductInCategory(category.id, product.id, "up")}
                              onMoveDown={() => moveProductInCategory(category.id, product.id, "down")}
                              onEdit={openEditProductDialog}
                            />
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

      <CategoryEditDialog
        category={editingCategory}
        mode="edit"
        maxOrder={Math.max(1, categories.length)}
        open={isCategoryDialogOpen}
        onOpenChange={setIsCategoryDialogOpen}
        onUpdated={async () => {
          await refreshCategories();
          if (openCategory) {
            const categoryId = Number.parseInt(openCategory, 10);
            if (Number.isFinite(categoryId)) {
              await fetchProductsForCategory(categoryId, true);
            }
          }
        }}
      />

      <CategoryEditDialog
        category={null}
        mode="create"
        maxOrder={Math.max(1, categories.length + 1)}
        open={isCreateCategoryDialogOpen}
        onOpenChange={setIsCreateCategoryDialogOpen}
        onUpdated={refreshCategories}
      />

      <ProductDialog
        mode="create"
        open={isCreateProductDialogOpen}
        onOpenChange={setIsCreateProductDialogOpen}
        categories={categories}
        onSaved={handleProductSaved}
      />

      <ProductDialog
        mode="edit"
        open={isEditProductDialogOpen}
        onOpenChange={setIsEditProductDialogOpen}
        categories={categories}
        initialProduct={editingProduct}
        onSaved={handleProductSaved}
      />
    </div>
  );
}