import Link from "next/link";
import { Fragment } from "react";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { titleXL } from "@/lib/ui";

export type Crumb = { label: string; href?: string };

/**
 * Wayfinding for inner pages: where am I (breadcrumb), what is this (title).
 * The last crumb is the current page and is not a link.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
    return (
        <Breadcrumb>
            <BreadcrumbList className="text-[13px]">
                {items.map((item, i) => {
                    const isLast = i === items.length - 1;
                    return (
                        <Fragment key={`${item.label}-${i}`}>
                            <BreadcrumbItem>
                                {isLast || !item.href ? (
                                    <BreadcrumbPage className="max-w-[45vw] truncate font-medium text-gray-900">
                                        {item.label}
                                    </BreadcrumbPage>
                                ) : (
                                    <BreadcrumbLink asChild>
                                        <Link href={item.href} className="rounded transition-colors hover:text-mainRojo-200">
                                            {item.label}
                                        </Link>
                                    </BreadcrumbLink>
                                )}
                            </BreadcrumbItem>
                            {!isLast && <BreadcrumbSeparator />}
                        </Fragment>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}

export default function PageHeader({
    title,
    crumbs,
    subtitle,
}: {
    title: string;
    crumbs: Crumb[];
    subtitle?: string;
}) {
    return (
        <header className="mx-auto w-full max-w-[1200px] px-4 pb-2 pt-6 sm:px-6 sm:pt-8">
            <Breadcrumbs items={crumbs} />
            <h1 className={`${titleXL} mt-6 text-center sm:mt-8`}>{title}</h1>
            {subtitle && <p className="mx-auto mt-2 max-w-xl text-center text-gray-500">{subtitle}</p>}
        </header>
    );
}
