import { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Responsive product grid shared by every listing page. */
export function ProductGrid({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div
            className={cn(
                "mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-3 px-4 sm:gap-5 sm:px-6 md:grid-cols-3 xl:grid-cols-4",
                className
            )}
        >
            {children}
        </div>
    );
}

/** Placeholder tiles shaped like ProductCard, so the layout doesn't jump when data arrives. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
    return (
        <ProductGrid>
            <span className="sr-only" role="status">Cargando productos…</span>
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} aria-hidden className="rounded-[10px] bg-white p-3 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:p-[14px]">
                    <div className="aspect-square w-full animate-pulse rounded-[8px] bg-gray-100 motion-reduce:animate-none" />
                    <div className="mt-3 h-2.5 w-1/3 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
                    <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
                    <div className="mt-4 h-3 w-1/2 animate-pulse rounded bg-gray-100 motion-reduce:animate-none" />
                </div>
            ))}
        </ProductGrid>
    );
}
