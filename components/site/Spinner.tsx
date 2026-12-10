import { cn } from "@/lib/utils";

/** Brand activity indicator. Pass `label` to show (and announce) what is loading. */
export default function Spinner({
    label,
    className,
    size = "md",
}: {
    label?: string;
    className?: string;
    size?: "sm" | "md";
}) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn("flex items-center justify-center gap-3 text-gray-500", className)}
        >
            <span
                aria-hidden
                className={cn(
                    "inline-block animate-spin rounded-full border-gray-200 border-t-mainRojo-200 motion-reduce:animate-[spin_1.5s_linear_infinite]",
                    size === "sm" ? "h-4 w-4 border-2" : "h-7 w-7 border-[3px]"
                )}
            />
            {label ? <span className="text-sm">{label}</span> : <span className="sr-only">Cargando…</span>}
        </div>
    );
}
