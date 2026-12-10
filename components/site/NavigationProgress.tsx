'use client'

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { ROUTE_LOADING_EVENT } from "@/components/site/RouteLoadingSignal";

/**
 * Global feedback for page navigations (any internal <a>/<Link> on the site).
 *
 * Layered so the response always matches the wait:
 *  1. Instantly on click: the tapped link is marked `data-nav-pending` (dims) and a
 *     thin brand-red bar starts at the top — proof the tap registered.
 *  2. The bar trickles toward ~90% with decelerating steps (it never "finishes" early).
 *  3. Only if the page takes > 500ms, a small "Cargando…" pill materializes,
 *     so quick navigations never flash a loader.
 *  4. When the new route commits — and any route `loading.tsx` screen has been replaced
 *     by the real page — the bar completes to 100% and fades out.
 */

const SLOW_AFTER_MS = 500;
const GIVE_UP_AFTER_MS = 15000;

type Phase = "idle" | "loading" | "done";

function isInternalNavigation(anchor: HTMLAnchorElement, event: MouseEvent) {
    if (event.defaultPrevented) return false;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (anchor.target && anchor.target !== "_self") return false;
    if (anchor.hasAttribute("download")) return false;

    const href = anchor.getAttribute("href");
    if (!href || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) return false;

    let url: URL;
    try {
        url = new URL(anchor.href, window.location.href);
    } catch {
        return false;
    }
    if (url.origin !== window.location.origin) return false;

    // Same page (only the hash changes, or the exact same URL): no page load happens.
    const samePath = url.pathname === window.location.pathname && url.search === window.location.search;
    if (samePath) return false;

    return true;
}

export default function NavigationProgress() {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [phase, setPhase] = useState<Phase>("idle");
    const [progress, setProgress] = useState(0);
    const [slow, setSlow] = useState(false);

    const pendingAnchor = useRef<HTMLAnchorElement | null>(null);
    const timers = useRef<number[]>([]);
    const trickle = useRef<number | null>(null);
    const routeChanged = useRef(false);

    const clearTimers = () => {
        timers.current.forEach((t) => window.clearTimeout(t));
        timers.current = [];
        if (trickle.current) window.clearInterval(trickle.current);
        trickle.current = null;
    };

    const releaseAnchor = () => {
        pendingAnchor.current?.removeAttribute("data-nav-pending");
        pendingAnchor.current = null;
        document.documentElement.removeAttribute("data-navigating");
    };

    const finish = () => {
        routeChanged.current = false;
        clearTimers();
        releaseAnchor();
        setSlow(false);
        setProgress(1);
        setPhase("done");
        // Let the bar reach the end, then fade it away and reset.
        timers.current.push(window.setTimeout(() => {
            setPhase("idle");
            setProgress(0);
        }, 350));
    };

    // Start on click of any internal link (capture phase: before Next handles it).
    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            const anchor = (event.target as Element | null)?.closest?.("a");
            if (!anchor || !(anchor instanceof HTMLAnchorElement)) return;
            if (!isInternalNavigation(anchor, event)) return;

            clearTimers();
            releaseAnchor();

            routeChanged.current = false;
            pendingAnchor.current = anchor;
            anchor.setAttribute("data-nav-pending", "true");
            document.documentElement.setAttribute("data-navigating", "true");

            setSlow(false);
            setPhase("loading");
            setProgress(0.12);

            // Decelerating trickle toward 90%: honest motion that never claims to be done.
            // With reduced motion the bar holds still at a visible mark instead of creeping.
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduceMotion) {
                setProgress(0.5);
            } else {
                trickle.current = window.setInterval(() => {
                    setProgress((p) => p + (0.9 - p) * 0.08);
                }, 180);
            }

            timers.current.push(window.setTimeout(() => setSlow(true), SLOW_AFTER_MS));
            timers.current.push(window.setTimeout(finish, GIVE_UP_AFTER_MS));
        };

        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // The new route committed: complete, unless a loading.tsx screen is still showing.
    useEffect(() => {
        if (phase !== "loading") return;
        routeChanged.current = true;
        // Wait a frame: loading.tsx (deeper in the tree) registers itself after this effect runs.
        const raf = window.requestAnimationFrame(() => {
            if (!window.__routeLoading) finish();
        });
        return () => window.cancelAnimationFrame(raf);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname, searchParams]);

    // The loading.tsx screen went away (real content arrived): complete.
    useEffect(() => {
        const onRouteLoading = () => {
            if (routeChanged.current && !window.__routeLoading) finish();
        };
        window.addEventListener(ROUTE_LOADING_EVENT, onRouteLoading);
        return () => window.removeEventListener(ROUTE_LOADING_EVENT, onRouteLoading);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Back/forward and unmount: never leave the indicator stuck.
    useEffect(() => {
        const onPop = () => phase === "loading" && finish();
        window.addEventListener("popstate", onPop);
        return () => window.removeEventListener("popstate", onPop);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phase]);

    useEffect(() => () => { clearTimers(); releaseAnchor(); }, []);

    const visible = phase !== "idle";

    return (
        <>
            {/* Top progress bar */}
            <div
                aria-hidden={!visible}
                className={cn(
                    "pointer-events-none fixed inset-x-0 top-0 z-[200] h-[3px] transition-opacity duration-300",
                    visible ? "opacity-100" : "opacity-0",
                    phase === "done" && "delay-150"
                )}
            >
                <div
                    role="progressbar"
                    aria-label="Cargando página"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress * 100)}
                    className="h-full origin-left bg-mainRojo-200 shadow-[0_0_8px_rgba(197,49,51,0.6)] transition-transform duration-200 ease-out motion-reduce:transition-none"
                    style={{ transform: `scaleX(${progress})` }}
                />
            </div>

            {/* Slow-load pill: only appears when the wait is noticeable */}
            <div
                role="status"
                aria-live="polite"
                className={cn(
                    "pointer-events-none fixed left-1/2 top-[76px] z-[200] -translate-x-1/2 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity",
                    slow && phase === "loading" ? "translate-y-0 scale-100 opacity-100" : "-translate-y-1 scale-95 opacity-0"
                )}
            >
                {slow && phase === "loading" && (
                    <div className="material-bar flex items-center gap-2.5 rounded-full border border-black/[0.06] py-2 pl-3 pr-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                        <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-gray-200 border-t-mainRojo-200 motion-reduce:animate-[spin_1.5s_linear_infinite]" />
                        <span className="font-poppins text-[13px] font-medium tracking-[-0.01em] text-gray-800">Cargando…</span>
                    </div>
                )}
            </div>
        </>
    );
}
