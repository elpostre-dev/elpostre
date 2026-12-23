import { NextResponse } from "next/server";

/**
 * Retired: confirmation emails are sent by lib/saveOrder when the order is saved. This route
 * let anyone send mail from the bakery's account. It still answers for tabs opened before that.
 */
export async function POST() {
    return NextResponse.json({ error: "Gone" }, { status: 410 });
}
