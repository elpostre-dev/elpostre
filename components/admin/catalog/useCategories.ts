import { useCallback, useEffect, useState } from "react";
import type { Category } from "./types";

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/categories?includeHidden=true", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Failed to fetch categories");
      }
      const data: Category[] = await res.json();
      setCategories(data);
    } catch (err) {
      console.error("Error fetching categories:", err);
      setError("No se pudieron cargar las categorías.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    setCategories,
    loading,
    error,
    refreshCategories: fetchCategories,
  };
}
