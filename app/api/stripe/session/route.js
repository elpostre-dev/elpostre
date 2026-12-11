import Stripe from "stripe";
import { checkPickupDate } from "@/lib/blockedDates";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const host = process.env.NEXT_PUBLIC_HOST;

const json = (data, status) =>
    new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

// https://blog.stackademic.com/nextjs-with-stripe-payment-integration-part-1-d9ece0aa70c7
export const POST = async (request) => {

    const body = await request.json();

    // The pickup day is checked here and stamped on the Stripe session; /api/orders reads it
    // back from Stripe, so the paid day is always the checked day.
    const pickupDateKey = body?.orderInfo?.pickupDateKey;
    const pickupTime = typeof body?.orderInfo?.pickupTime === "string" ? body.orderInfo.pickupTime.slice(0, 100) : "";
    let pickupCheck;
    try {
        pickupCheck = await checkPickupDate(pickupDateKey);
    } catch (err) {
        // Fail closed: if we can't confirm the day is open, don't take the payment.
        console.error("Pickup date check failed", err);
        return json({ error: "pickup_date_check_failed" }, 503);
    }
    if (!pickupCheck.ok) return json({ error: pickupCheck.error }, pickupCheck.status);

    const stripe_products = body.products.map((product) => {
        return {
            price_data: {
                currency: "mxn", // Set currency to Mexican Peso
                product_data: {
                    name: product.nombre + " - " + product.tamanio,
                },
                unit_amount: product.precio * 100, // Ensure amount is multiplied by 100 for correct Stripe format
            },
            quantity: product.cantidad,
        };
    })

    try {

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"], // Only allow card payments
            line_items: stripe_products,
            mode: "payment",
            discounts: body?.code ? [{ coupon: body.code }] : [],
            cancel_url: `${host}/carrito`,
            success_url: `${host}/success?session_id={CHECKOUT_SESSION_ID}`,
            metadata: {
                pickup_date_key: pickupDateKey,
                pickup_time: pickupTime,
            },
        });

        return new Response(JSON.stringify({ sessionId: session.id }), { status: 200 });

    } catch (err) {

        console.log("err", err);
        return new Response(err.message, { status: 500 });

    }
}
