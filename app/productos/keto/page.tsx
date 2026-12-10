import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Keto",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function KetoPage() {
    return <CategoryProductsContent categoryId={5} fallbackTitle="Keto" />;
}
