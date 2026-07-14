import { Metadata } from "next";
import CategoryProductsContent from "./CategoryProductsContent";

type PageProps = {
  params: {
    slug: string;
  };
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const categoryName = params.slug.replace(/-/g, " ");
  return {
    title: `Productos - ${categoryName}`,
  };
}

export default function CategoryProductsPage({ params }: PageProps) {
  return <CategoryProductsContent slug={params.slug} />;
}
