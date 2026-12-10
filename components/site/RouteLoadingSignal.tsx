'use client'

import { useEffect } from "react";

/**
 * Rendered inside route `loading.tsx` files. While it is mounted, the page is still
 * streaming in, so NavigationProgress keeps its bar running instead of finishing
 * as soon as the URL changes.
 */
export const ROUTE_LOADING_EVENT = "elpostre:route-loading";

export default function RouteLoadingSignal() {
    useEffect(() => {
        window.__routeLoading = (window.__routeLoading ?? 0) + 1;
        window.dispatchEvent(new Event(ROUTE_LOADING_EVENT));
        return () => {
            window.__routeLoading = Math.max(0, (window.__routeLoading ?? 1) - 1);
            window.dispatchEvent(new Event(ROUTE_LOADING_EVENT));
        };
    }, []);
    return null;
}

declare global {
    interface Window {
        __routeLoading?: number;
    }
}
