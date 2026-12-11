import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dbDateToKey, isDateKey, keyToDbDate, todayKey } from "@/lib/pickupDates";

export const dynamic = "force-dynamic";

/** Public: upcoming days with no online pickup orders, as `yyyy-MM-dd` keys. */
export async function GET() {
    try {
        const rows = await prisma.blocked_dates.findMany({
            where: { date: { gte: keyToDbDate(todayKey()) } },
            orderBy: { date: "asc" },
            select: { date: true },
        });
        return NextResponse.json(
            { dates: rows.map((r) => dbDateToKey(r.date)) },
            { headers: { "Cache-Control": "no-store" } }
        );
    } catch (error) {
        console.error("Error fetching blocked dates:", error);
        return NextResponse.json({ error: "Error fetching blocked dates" }, { status: 500 });
    }
}

/** Admin: block or unblock one day. Body: `{ date: "yyyy-MM-dd", blocked: boolean }`. Idempotent. */
export async function PUT(request: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { date, blocked } = (body ?? {}) as { date?: unknown; blocked?: unknown };
    if (!isDateKey(date) || typeof blocked !== "boolean") {
        return NextResponse.json({ error: "Expected { date: 'yyyy-MM-dd', blocked: boolean }" }, { status: 400 });
    }

    try {
        const dbDate = keyToDbDate(date);
        if (blocked) {
            await prisma.blocked_dates.upsert({
                where: { date: dbDate },
                create: { date: dbDate },
                update: {},
            });
        } else {
            await prisma.blocked_dates.deleteMany({ where: { date: dbDate } });
        }
        return NextResponse.json({ date, blocked });
    } catch (error) {
        console.error("Error updating blocked date:", error);
        return NextResponse.json({ error: "Error updating blocked date" }, { status: 500 });
    }
}
