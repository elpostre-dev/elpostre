import { addDays, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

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
