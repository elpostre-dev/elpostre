'use client';

import { useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { addDays, differenceInCalendarDays, format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import Spinner from "@/components/site/Spinner";
import { btnGhost, focusRing, titleL } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { PICKUP_WINDOW_DAYS, keyToLocalDate, toDateKey, todayKey } from "@/lib/pickupDates";

type BlockedDatesResponse = { dates: string[] };

const ENDPOINT = "/api/blocked-dates";

const fetcher = async (url: string): Promise<BlockedDatesResponse> => {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Failed to load blocked dates (${res.status})`);
    return res.json();
};

/** Collapse sorted day keys into runs of consecutive days. */
function toRanges(keys: string[]): string[][] {
    const ranges: string[][] = [];
    for (const key of keys) {
        const last = ranges[ranges.length - 1];
        if (last && differenceInCalendarDays(keyToLocalDate(key), keyToLocalDate(last[last.length - 1])) === 1) {
            last.push(key);
        } else {
            ranges.push([key]);
        }
    }
    return ranges;
}

function rangeLabel(range: string[]) {
    const start = keyToLocalDate(range[0]);
    if (range.length === 1) return format(start, "EEEE d 'de' MMMM", { locale: es });
    const end = keyToLocalDate(range[range.length - 1]);
    const sameMonth = start.getMonth() === end.getMonth();
    return `${format(start, sameMonth ? "EEE d" : "EEE d MMM", { locale: es })} – ${format(end, "EEE d 'de' MMMM", { locale: es })}`;
}

type SaveState = "idle" | "saving" | "saved" | "error";

export default function BlockedDatesAdmin() {
    const { data, error, isLoading, mutate } = useSWR(ENDPOINT, fetcher, { revalidateOnFocus: true });
    const [saveState, setSaveState] = useState<SaveState>("idle");
    const queue = useRef<Promise<unknown>>(Promise.resolve());
    const pending = useRef(0);

    const keys = useMemo(() => [...(data?.dates ?? [])].sort(), [data]);
    const selected = useMemo(() => keys.map(keyToLocalDate), [keys]);
    const ranges = useMemo(() => toRanges(keys), [keys]);

    const today = keyToLocalDate(todayKey());
    const windowEnd = addDays(today, PICKUP_WINDOW_DAYS);

    /**
     * Optimistic: the calendar flips instantly and writes are serialized, so rapid taps on the
     * same day land in order. We only reconcile with the server once the queue is empty: a
     * refetch while later saves are still in flight would drop their optimistic state.
     */
    const hadError = useRef(false);

    function setBlocked(dayKeys: string[], blocked: boolean) {
        const set = new Set(keys);
        dayKeys.forEach((k) => (blocked ? set.add(k) : set.delete(k)));
        mutate({ dates: [...set].sort() }, { revalidate: false });

        pending.current += 1;
        setSaveState("saving");
        queue.current = queue.current
            .then(async () => {
                for (const date of dayKeys) {
                    const res = await fetch(ENDPOINT, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ date, blocked }),
                    });
                    if (!res.ok) throw new Error(`Save failed (${res.status})`);
                }
            })
            .catch((err) => {
                console.error(err);
                hadError.current = true;
            })
            .finally(() => {
                pending.current -= 1;
                if (pending.current > 0) return;
                const failed = hadError.current;
                hadError.current = false;
                setSaveState(failed ? "error" : "saved");
                if (failed) mutate(); // show what's actually saved
            });
    }

    return (
        <section className="mx-auto w-full max-w-screen-xl px-4 py-8 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h2 className={titleL}>Días sin pedidos en línea</h2>
                    <p className="mt-1 max-w-prose text-sm text-gray-500">
                        Toca un día para cerrarlo; tócalo otra vez para abrirlo. Los clientes no podrán elegir
                        días cerrados como fecha de recogida en el carrito.
                    </p>
                </div>
                <p
                    aria-live="polite"
                    className={cn(
                        "min-h-5 text-sm font-medium transition-opacity duration-200",
                        saveState === "idle" && "opacity-0",
                        saveState === "saving" && "text-gray-500",
                        saveState === "saved" && "text-emerald-600",
                        saveState === "error" && "text-mainRojo-200"
                    )}
                >
                    {saveState === "saving" && "Guardando…"}
                    {saveState === "saved" && "Cambios guardados"}
                    {saveState === "error" && "No se pudo guardar. Revisa tu conexión e intenta de nuevo."}
                </p>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-20">
                    <Spinner label="Cargando calendario…" />
                </div>
            ) : error ? (
                <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600">
                    No pudimos cargar los días cerrados.{" "}
                    <button type="button" onClick={() => mutate()} className={cn(btnGhost, "min-h-0 px-2 py-1")}>
                        Reintentar
                    </button>
                </div>
            ) : (
                <div className="mt-6 grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)]">
                    {/* Calendar */}
                    <div className="w-fit max-w-full rounded-2xl border border-gray-200 bg-white p-2 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)]">
                        <Calendar
                            mode="multiple"
                            locale={es}
                            numberOfMonths={2}
                            showOutsideDays={false}
                            fromDate={today}
                            selected={selected}
                            onSelect={(_days, day, modifiers) => setBlocked([toDateKey(day)], !modifiers.selected)}
                            disabled={{ before: today }}
                            modifiers={{ pickupWindow: { from: addDays(today, 1), to: windowEnd } }}
                            modifiersClassNames={{
                                pickupWindow: "after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-current after:opacity-40",
                            }}
                            classNames={{
                                cell: "relative h-10 w-10 p-0 text-center text-sm focus-within:relative focus-within:z-20",
                                head_cell: "w-10 text-[0.8rem] font-normal text-gray-500",
                                day: cn(
                                    "relative h-10 w-10 rounded-full p-0 font-medium text-gray-900 transition-[transform,background-color,color] duration-150 hover:bg-gray-100 active:scale-90 active:duration-75 motion-reduce:transform-none",
                                    focusRing
                                ),
                                day_selected:
                                    "!bg-mainRojo-200 !text-white line-through decoration-white/60 hover:!bg-mainRojo-300",
                                day_today: "ring-1 ring-inset ring-gray-300",
                                day_disabled: "text-gray-300 hover:bg-transparent",
                                caption_label: "font-poppins text-sm font-semibold capitalize tracking-[-0.01em]",
                            }}
                        />
                        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-gray-100 px-3 pb-2 pt-3 text-xs text-gray-500">
                            <span className="inline-flex items-center gap-2">
                                <span className="h-3 w-3 rounded-full bg-mainRojo-200" aria-hidden /> Cerrado
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <span className="h-1 w-1 rounded-full bg-gray-500" aria-hidden /> Días que hoy se pueden pedir en el carrito
                            </span>
                        </div>
                    </div>

                    {/* Upcoming closures */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-5">
                        <h3 className="font-poppins text-base font-semibold tracking-[-0.02em] text-gray-900">
                            Próximos cierres
                        </h3>
                        {ranges.length === 0 ? (
                            <p className="mt-3 text-sm text-gray-500">
                                No hay días cerrados. Los clientes pueden pedir cualquier día dentro de la ventana de pedidos.
                            </p>
                        ) : (
                            <ul className="mt-3 divide-y divide-gray-100">
                                {ranges.map((range) => (
                                    <li key={range[0]} className="flex items-center justify-between gap-3 py-2.5">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-gray-900 first-letter:uppercase">
                                                {rangeLabel(range)}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {range.length === 1 ? "1 día" : `${range.length} días`}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setBlocked(range, false)}
                                            className={cn(btnGhost, "min-h-9 shrink-0 px-3 text-[13px]")}
                                        >
                                            Reabrir
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
