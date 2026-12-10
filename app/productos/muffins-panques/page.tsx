import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Muffins y Panqués",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function MuffinsPanquesPage() {
    return <CategoryProductsContent categoryId={6} fallbackTitle="Muffins y panques" />;
}
