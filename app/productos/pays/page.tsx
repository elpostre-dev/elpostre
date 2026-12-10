import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Pays",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function PaysPage() {
    return <CategoryProductsContent categoryId={2} fallbackTitle="Pays" />;
}
