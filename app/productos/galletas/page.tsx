import { Metadata } from "next";
import CategoryProductsContent from "../categoria/[slug]/CategoryProductsContent";

export const metadata: Metadata = {
    title: "Galletas",
};

// Legacy URL (kept for the sitemap and old links): renders the shared category view.
export default function GalletasPage() {
    return <CategoryProductsContent categoryId={4} fallbackTitle="Galletas" />;
}
