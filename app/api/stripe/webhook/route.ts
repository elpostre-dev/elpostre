import Stripe from "stripe";
import { NextResponse } from "next/server";
import { saveOrderFromSession } from "@/lib/saveOrder";

export const runtime = "nodejs";
export const maxDuration = 60;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

/**
 * Stripe calls this when a checkout is paid, whether or not the customer comes back to
 * /success. Any non-2xx answer makes Stripe retry later, so failures must not return 200.
 */
export async function POST(request: Request) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
        console.error("STRIPE_WEBHOOK_SECRET is not set");
        return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
    }

    let event: Stripe.Event;
    try {
        const signature = request.headers.get("stripe-signature") ?? "";
        event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
    } catch (err) {
        console.error("Invalid Stripe webhook signature:", err);
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        const sessionId = event.data.object.id;
        try {
            const result = await saveOrderFromSession(stripe, sessionId);
            if (result.status !== "saved") console.warn(`Checkout session ${sessionId} not saved: ${result.status}`);
        } catch (err) {
            console.error(`Could not save the order for paid session ${sessionId}:`, err);
            return NextResponse.json({ error: "Could not save order" }, { status: 500 });
        }
    }

    return NextResponse.json({ received: true });
}
