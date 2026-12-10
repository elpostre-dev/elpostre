import Image from "next/image";
import Link from "next/link";
import { ReactNode } from "react";
import { btnPrimary, btnSecondary } from "@/lib/ui";
import iconRojo from "@/public/landing/icon-rojo.png";

type Action = { label: string; href: string };

/**
 * Full-height empty / error / not-found state. Always tells people
 * what happened and gives them a way forward (never a dead end).
 */
export default function StatusMessage({
    eyebrow,
    title,
    message,
    primary,
    secondary,
    children,
}: {
    eyebrow?: string;
    title: string;
    message?: ReactNode;
    primary?: Action;
    secondary?: Action;
    children?: ReactNode;
}) {
    return (
        <section className="flex min-h-[60vh] flex-1 items-center justify-center px-4 py-16">
            <div className="mx-auto max-w-md text-center">
                <Image src={iconRojo} alt="" width={72} height={72} className="mx-auto h-[72px] w-[72px]" />
                {eyebrow && (
                    <p className="mt-6 font-poppins text-sm font-semibold uppercase tracking-[0.08em] text-mainRojo-200">
                        {eyebrow}
                    </p>
                )}
                <h1 className="mt-3 font-poppins text-[28px] font-bold leading-tight tracking-[-0.05em] text-gray-900 sm:text-[32px]">
                    {title}
                </h1>
                {message && <p className="mt-3 text-base leading-relaxed text-gray-500">{message}</p>}
                {children}
                {(primary || secondary) && (
                    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        {primary && (
                            <Link href={primary.href} className={btnPrimary}>
                                {primary.label}
                            </Link>
                        )}
                        {secondary && (
                            <Link href={secondary.href} className={btnSecondary}>
                                {secondary.label}
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
