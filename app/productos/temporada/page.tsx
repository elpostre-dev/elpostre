import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Temporada",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function TemporadaPage() {
    return <CategoryProductsContent categoryId={8} fallbackTitle="Temporada" />;
}
