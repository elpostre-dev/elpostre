import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Individuales",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function IndividualesPage() {
    return <CategoryProductsContent categoryId={7} fallbackTitle="Individuales" />;
}
