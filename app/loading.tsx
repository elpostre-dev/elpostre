import NavBar from "@/components/Navbar";
import Spinner from "@/components/site/Spinner";
import RouteLoadingSignal from "@/components/site/RouteLoadingSignal";

/**
 * Route-level loading UI (server-rendered pages such as /productos/[id]).
 * The navbar stays in place so the screen never goes blank, and the spinner
 * fades in only after a short delay, so fast loads never flash a loader.
 * The top progress bar (NavigationProgress) covers the instant feedback.
 */
export default function GlobalLoading() {
    return (
        <main className="flex min-h-screen flex-col bg-white">
            <RouteLoadingSignal />
            <NavBar />
            <div className="flex flex-1 items-center justify-center py-32 opacity-0 [animation:fade-in_200ms_ease-out_300ms_forwards] motion-reduce:[animation:fade-in_1ms_linear_300ms_forwards]">
                <Spinner label="Cargando…" />
            </div>
        </main>
    );
}
