"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Category, Product, ProductVariation } from "./types";

const temporadaBySlug = "temporada";

function emptyProduct(category: Category | null): Product {
  return {
    id: 0,
    nombre: "",
    descripcion: "",
    categoria_id: category?.id ?? 0,
    orden_categoria: 1,
    categoria_nombre: category?.nombre ?? "",
    categoria_slug: category?.slug,
    fotos: [],
    temporada: null,
    activo: true,
    en_venta: true,
    variaciones: [],
  };
}

export default function ProductDialog({
  open,
  onOpenChange,
  mode,
  initialProduct,
  categories,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialProduct?: Product | null;
  categories: Category[];
  onSaved: () => Promise<void> | void;
}) {
  const [product, setProduct] = useState<Product>(() => emptyProduct(categories[0] ?? null));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [newVariation, setNewVariation] = useState<ProductVariation>({
    id: -1,
    producto_id: 0,
    tamanio: "",
    precio: 0,
    personas: "",
  });

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === product.categoria_id) ?? null,
    [categories, product.categoria_id]
  );
  const maxOrderForCategory = useMemo(() => {
    if (!selectedCategory) return 1;
    return selectedCategory.productCount + (mode === "create" ? 1 : 0);
  }, [selectedCategory, mode]);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialProduct) {
      setProduct(initialProduct);
      setFormError(null);
      return;
    }
    setProduct(emptyProduct(categories[0] ?? null));
    setFormError(null);
  }, [open, mode, initialProduct, categories]);

  const handleCategoryChange = (categoryIdRaw: string) => {
    const categoryId = Number.parseInt(categoryIdRaw, 10);
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    setProduct((prev) => ({
      ...prev,
      categoria_id: category.id,
      orden_categoria: mode === "create" ? category.productCount + 1 : 1,
      categoria_nombre: category.nombre,
      categoria_slug: category.slug,
      temporada: category.slug === temporadaBySlug ? prev.temporada : null,
    }));
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      for (const file of event.target.files) {
        formData.append("files", file);
      }
      const response = await fetch("/api/uploadImage", { method: "POST", body: formData });
      if (!response.ok) {
        throw new Error("Image upload failed");
      }
      const data = await response.json();
      const urls: string[] = Array.isArray(data?.imageUrls) ? data.imageUrls : [];
      setProduct((prev) => ({ ...prev, fotos: [...prev.fotos, ...urls] }));
    } catch (error) {
      console.error("Error uploading images:", error);
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const addVariation = () => {
    if (!newVariation.tamanio.trim() || !newVariation.personas.trim() || !Number.isFinite(newVariation.precio)) {
      return;
    }
    setProduct((prev) => ({
      ...prev,
      variaciones: [...prev.variaciones, { ...newVariation, id: Math.min(-1, -1 - prev.variaciones.length) }],
    }));
    setNewVariation({ id: -1, producto_id: 0, tamanio: "", precio: 0, personas: "" });
  };

  const saveProduct = async () => {
    setFormError(null);
    if (!product.nombre.trim() || !product.descripcion.trim() || !product.categoria_id || product.variaciones.length === 0) {
      setFormError("Completa todos los campos requeridos y agrega al menos una variación.");
      return;
    }
    if (
      !Number.isInteger(product.orden_categoria) ||
      product.orden_categoria < 1 ||
      product.orden_categoria > maxOrderForCategory
    ) {
      setFormError(`El orden debe estar entre 1 y ${maxOrderForCategory}.`);
      return;
    }
    setIsSaving(true);
    try {
      const payload = {
        ...product,
        variaciones: product.variaciones.map((variation) => ({
          ...variation,
          precio: Number(variation.precio),
        })),
      };
      const response = await fetch(mode === "create" ? "/api/products" : "/api/updateProductWithId", {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`Failed to ${mode} product`);
      }
      await onSaved();
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving product:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Nuevo producto" : "Editar producto"}</DialogTitle>
          <DialogDescription>Administra nombre, categoría, imágenes, estado y variaciones.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-4 rounded-lg border p-4">
            <h3 className="font-semibold">Detalles</h3>
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={product.nombre}
                onChange={(event) => setProduct((prev) => ({ ...prev, nombre: event.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Descripción</Label>
              <Textarea
                value={product.descripcion}
                onChange={(event) => setProduct((prev) => ({ ...prev, descripcion: event.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Categoría</Label>
              <Select value={String(product.categoria_id || "")} onValueChange={handleCategoryChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      #{category.orden} {category.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Orden en categoría</Label>
              <Input
                type="number"
                min={1}
                max={maxOrderForCategory}
                value={product.orden_categoria}
                onChange={(event) =>
                  setProduct((prev) => ({
                    ...prev,
                    orden_categoria: Number.parseInt(event.target.value, 10),
                  }))
                }
              />
              <p className="text-xs text-gray-500">Rango permitido: 1 a {maxOrderForCategory}</p>
            </div>
            {selectedCategory?.slug === temporadaBySlug && (
              <div className="space-y-2">
                <Label>Temporada</Label>
                <Input
                  value={product.temporada ?? ""}
                  onChange={(event) => setProduct((prev) => ({ ...prev, temporada: event.target.value }))}
                  placeholder="Navidad, San Valentín, etc."
                />
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="visible-product">Visible</Label>
              <Switch
                id="visible-product"
                checked={product.activo}
                onCheckedChange={(checked) => setProduct((prev) => ({ ...prev, activo: checked }))}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="sale-product">En venta</Label>
              <Switch
                id="sale-product"
                checked={product.en_venta}
                onCheckedChange={(checked) => setProduct((prev) => ({ ...prev, en_venta: checked }))}
              />
            </div>
          </section>

          <section className="space-y-4 rounded-lg border p-4">
            <h3 className="font-semibold">Imágenes</h3>
            <label className="inline-flex cursor-pointer items-center rounded-md border px-3 py-2 text-sm">
              Subir imágenes
              <input className="hidden" type="file" accept="image/*" multiple onChange={handleImageUpload} />
            </label>
            {isUploading && <p className="text-sm text-gray-500">Subiendo imágenes...</p>}
            <div className="grid grid-cols-2 gap-2">
              {product.fotos.map((photo, index) => (
                <div key={`${photo}-${index}`} className="relative overflow-hidden rounded border bg-gray-100">
                  <img src={photo} alt={`Producto ${index + 1}`} className="h-24 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setProduct((prev) => ({ ...prev, fotos: prev.fotos.filter((_, currentIndex) => currentIndex !== index) }))
                    }
                    className="absolute right-1 top-1 rounded-full bg-red-500 p-1 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="space-y-3 rounded-lg border p-4">
          <h3 className="font-semibold">Variaciones</h3>
          <div className="grid gap-2 lg:grid-cols-4">
            <Input
              placeholder="Tamaño"
              value={newVariation.tamanio}
              onChange={(event) => setNewVariation((prev) => ({ ...prev, tamanio: event.target.value }))}
            />
            <Input
              placeholder="Personas"
              value={newVariation.personas}
              onChange={(event) => setNewVariation((prev) => ({ ...prev, personas: event.target.value }))}
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Precio"
              value={newVariation.precio}
              onChange={(event) => setNewVariation((prev) => ({ ...prev, precio: Number(event.target.value) }))}
            />
            <Button type="button" onClick={addVariation}>
              Agregar variación
            </Button>
          </div>
          <div className="space-y-2">
            {product.variaciones.map((variation, index) => (
              <div key={`${variation.id}-${index}`} className="grid gap-2 rounded-md border p-3 lg:grid-cols-4">
                <Input
                  value={variation.tamanio}
                  onChange={(event) =>
                    setProduct((prev) => ({
                      ...prev,
                      variaciones: prev.variaciones.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, tamanio: event.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  value={variation.personas}
                  onChange={(event) =>
                    setProduct((prev) => ({
                      ...prev,
                      variaciones: prev.variaciones.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, personas: event.target.value } : item
                      ),
                    }))
                  }
                />
                <Input
                  type="number"
                  step="0.01"
                  value={variation.precio}
                  onChange={(event) =>
                    setProduct((prev) => ({
                      ...prev,
                      variaciones: prev.variaciones.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, precio: Number(event.target.value) } : item
                      ),
                    }))
                  }
                />
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() =>
                    setProduct((prev) => ({
                      ...prev,
                      variaciones: prev.variaciones.filter((_, itemIndex) => itemIndex !== index),
                    }))
                  }
                >
                  Eliminar
                </Button>
              </div>
            ))}
          </div>
        </section>
        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={saveProduct} disabled={isSaving}>
            {isSaving ? "Guardando..." : mode === "create" ? "Crear producto" : "Guardar cambios"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
