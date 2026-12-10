import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Pasteles",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function PastelesPage() {
    return <CategoryProductsContent categoryId={1} fallbackTitle="Pasteles" />;
}
