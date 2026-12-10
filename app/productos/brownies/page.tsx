import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Brownies",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function BrowniesPage() {
    return <CategoryProductsContent categoryId={3} fallbackTitle="Brownies" />;
}
