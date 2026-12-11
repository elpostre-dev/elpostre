import { addDays, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { es } from "date-fns/locale";

/** Pickup days are calendar days in the store's time zone, keyed as `yyyy-MM-dd`. */
export const STORE_TZ = "America/Monterrey";

/** How many days ahead (after today) customers can schedule a pickup. */
export const PICKUP_WINDOW_DAYS = 9;

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Calendar day the user picked (local calendar, as the date picker shows it). */
export function toDateKey(date: Date): string {
    return format(date, "yyyy-MM-dd");
}

/** Local-midnight Date for a key, for feeding the date picker. */
export function keyToLocalDate(key: string): Date {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
}

export function isDateKey(value: unknown): value is string {
    if (typeof value !== "string" || !KEY_RE.test(value)) return false;
    const date = keyToLocalDate(value);
    return toDateKey(date) === value; // rejects 2026-02-31 etc.
}

/** Today in the store's time zone. */
export function todayKey(): string {
    return formatInTimeZone(new Date(), STORE_TZ, "yyyy-MM-dd");
}

/** Prisma `@db.Date` <-> key. Postgres DATE values come back as UTC midnight. */
export function keyToDbDate(key: string): Date {
    return new Date(`${key}T00:00:00.000Z`);
}

export function dbDateToKey(date: Date): string {
    return date.toISOString().slice(0, 10);
}

/** Pickup is offered from tomorrow through PICKUP_WINDOW_DAYS days out (store time zone). */
export function isWithinPickupWindow(key: string, today: string = todayKey()): boolean {
    const last = toDateKey(addDays(keyToLocalDate(today), PICKUP_WINDOW_DAYS));
    return key > today && key <= last;
}

/**
 * `orders.pickup_date` keeps its legacy format (ISO instant of the day's start),
 * here pinned to midnight in the store's time zone, e.g. `2026-12-20T06:00:00.000Z`.
 */
export function keyToStoredPickupDate(key: string): string {
    return fromZonedTime(`${key}T00:00:00`, STORE_TZ).toISOString();
}

/**
 * Display a stored `orders.pickup_date` as the store's calendar day, whatever the viewer's
 * time zone (an instant at Monterrey midnight is the previous day further west).
 * Plain `yyyy-MM-dd[ ...]` values are shown as-is; anything unparseable is returned raw.
 */
export function formatPickupDate(stored: string | null | undefined, pattern: string): string {
    if (!stored) return "";
    const plain = /^(\d{4}-\d{2}-\d{2})(?:\s|$)/.exec(stored);
    if (plain && isDateKey(plain[1])) return format(keyToLocalDate(plain[1]), pattern, { locale: es });
    const instant = new Date(stored);
    if (Number.isNaN(instant.getTime())) return stored;
    return formatInTimeZone(instant, STORE_TZ, pattern, { locale: es });
}
