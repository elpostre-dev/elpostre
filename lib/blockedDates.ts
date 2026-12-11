import { prisma } from "@/lib/prisma";
import { isDateKey, isWithinPickupWindow, keyToDbDate } from "@/lib/pickupDates";

export type PickupDateCheck =
    | { ok: true }
    | { ok: false; status: 400 | 409; error: "invalid_pickup_date" | "pickup_date_unavailable" };

/**
 * Server-side source of truth for "can a customer pick up on this day?".
 * Throws if the database can't be reached: callers should fail closed.
 */
export async function checkPickupDate(key: unknown): Promise<PickupDateCheck> {
    if (!isDateKey(key)) return { ok: false, status: 400, error: "invalid_pickup_date" };
    if (!isWithinPickupWindow(key)) return { ok: false, status: 409, error: "pickup_date_unavailable" };

    const blocked = await prisma.blocked_dates.findUnique({ where: { date: keyToDbDate(key) } });
    if (blocked) return { ok: false, status: 409, error: "pickup_date_unavailable" };

    return { ok: true };
}
