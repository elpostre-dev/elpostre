"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Category } from "./types";

function toSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function CategoryEditDialog({
  category,
  open,
  onOpenChange,
  onUpdated,
  mode = "edit",
  maxOrder,
}: {
  category: Category | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => Promise<void> | void;
  mode?: "edit" | "create";
  maxOrder: number;
}) {
  const [draft, setDraft] = useState<Category | null>(category);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (mode === "create") {
      setDraft({
        id: 0,
        nombre: "",
        descripcion: "",
        slug: "nueva-categoria",
        imagen_url: null,
        orden: 1,
        visible: true,
        productCount: 0,
      });
      return;
    }
    setDraft(category);
  }, [category, mode, open]);

  const uploadCategoryImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length || !draft) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      for (const file of event.target.files) {
        formData.append("files", file);
      }
      const response = await fetch("/api/uploadImage", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Failed to upload category image");
      }
      const data = await response.json();
      const firstImage = Array.isArray(data?.imageUrls) ? data.imageUrls[0] : null;
      if (firstImage) {
        setDraft((prev) => (prev ? { ...prev, imagen_url: firstImage } : prev));
      }
    } catch (error) {
      console.error("Error uploading category image:", error);
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  };

  const save = async () => {
    if (!draft) return;
    setFormError(null);

    const generatedSlug = toSlug(draft.nombre);
    if (!generatedSlug) {
      setFormError("Escribe un nombre válido para generar el slug.");
      return;
    }
    if (!Number.isInteger(draft.orden) || draft.orden < 1 || draft.orden > maxOrder) {
      setFormError(`El orden debe estar entre 1 y ${maxOrder}.`);
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(mode === "create" ? "/api/categories" : `/api/categories/${draft.id}`, {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: draft.nombre,
          descripcion: draft.descripcion,
          slug: generatedSlug,
          imagen_url: draft.imagen_url,
          orden: draft.orden,
          visible: draft.visible,
        }),
      });
      if (!res.ok) throw new Error("Failed to update category");
      await onUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error("Error updating category:", error);
    } finally {
      setIsSaving(false);
    }
  };

  if (!draft) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[96vw] max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Nueva categoría" : "Editar categoría"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Crea una categoría con su slug, orden e imagen."
              : "Actualiza nombre, slug, orden, visibilidad e imagen de portada."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input value={draft.nombre} onChange={(event) => setDraft({ ...draft, nombre: event.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Slug</Label>
            <Input value={toSlug(draft.nombre) || "nueva-categoria"} readOnly />
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Textarea
              value={draft.descripcion}
              onChange={(event) => setDraft({ ...draft, descripcion: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Orden</Label>
            <Input
              type="number"
              min={1}
              max={maxOrder}
              value={draft.orden}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  orden: Number(event.target.value),
                })
              }
            />
            <p className="text-xs text-gray-500">Rango permitido: 1 a {maxOrder}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="visible-category">Visible en sitio público</Label>
            <Switch
              id="visible-category"
              checked={draft.visible}
              onCheckedChange={(checked) => setDraft({ ...draft, visible: checked })}
            />
          </div>
          <div className="space-y-2">
            <Label>Imagen de categoría</Label>
            <label className="inline-flex cursor-pointer items-center rounded border px-3 py-2 text-sm">
              Subir imagen
              <input type="file" accept="image/*" className="hidden" onChange={uploadCategoryImage} />
            </label>
            {isUploading && <p className="text-sm text-gray-500">Subiendo imagen...</p>}
            {draft.imagen_url && (
              <div className="overflow-hidden rounded border">
                <img src={draft.imagen_url} alt={draft.nombre} className="h-36 w-full object-cover" />
              </div>
            )}
          </div>
        </div>
        {formError && <p className="text-sm text-red-600">{formError}</p>}

        <div className="flex justify-end gap-2">
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={save} disabled={isSaving}>
              {isSaving ? "Guardando..." : mode === "create" ? "Crear categoría" : "Guardar categoría"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
