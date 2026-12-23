import type Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { formatInTimeZone } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { isDateKey, STORE_TZ } from "@/lib/pickupDates";
import { commentsFromMetadata } from "@/lib/checkoutMetadata";
import { sendOrderEmail } from "@/lib/orderEmail";

const include = { clients: true, order_items: { orderBy: { item_id: "asc" } } } satisfies Prisma.ordersInclude;

export type SavedOrder = Prisma.ordersGetPayload<{ include: typeof include }>;

export type SaveOrderResult =
    | { status: "saved"; order: SavedOrder }
    | { status: "unpaid" }
    /** Paid through the same Stripe account but not by this store's checkout (e.g. a payment link). */
    | { status: "not_store_order" };

const findOrder = (session_id: string) => prisma.orders.findUnique({ where: { session_id }, include });

async function readItems(stripe: Stripe, sessionId: string) {
    const items: { product_name: string; size: string; unit_price: number; quantity: number }[] = [];
    const lines = stripe.checkout.sessions.listLineItems(sessionId, {
        limit: 100,
        expand: ["data.price.product"],
    });
    for await (const line of lines) {
        const product = line.price?.product;
        const metadata = product && typeof product === "object" && !product.deleted ? product.metadata : {};
        // Sessions created before product metadata existed only have "Nombre - Tamaño".
        const label = line.description ?? "";
        const cut = label.lastIndexOf(" - ");
        items.push({
            product_name: metadata.nombre || (cut > 0 ? label.slice(0, cut) : label),
            size: metadata.tamanio || (cut > 0 ? label.slice(cut + 3) : ""),
            unit_price: (line.price?.unit_amount ?? 0) / 100,
            quantity: line.quantity ?? 1,
        });
    }
    return items;
}

/**
 * Saves the order of a paid Checkout session and sends its confirmation email.
 * Called by both the Stripe webhook and /success, in any order and any number of times:
 * `orders.session_id` is unique, so only one call creates the order and sends the email.
 * Throws if Stripe or the database fail, so the caller can report it and be retried.
 */
export async function saveOrderFromSession(stripe: Stripe, sessionId: string): Promise<SaveOrderResult> {
    const existing = await findOrder(sessionId);
    if (existing) return { status: "saved", order: existing };

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    // "no_payment_required" is an order fully covered by a discount.
    if (session.status !== "complete" || session.payment_status === "unpaid") return { status: "unpaid" };

    const metadata = session.metadata ?? {};
    if (!isDateKey(metadata.pickup_date_key)) return { status: "not_store_order" };

    const items = await readItems(stripe, sessionId);
    const name = metadata.customer_name || session.customer_details?.name || "Sin nombre";
    // Sessions created before the customer's data was stored in Stripe: keep the order and flag it.
    const incomplete = !metadata.customer_phone;

    let order: SavedOrder;
    try {
        order = await prisma.orders.create({
            data: {
                clients: {
                    create: {
                        name,
                        email: metadata.customer_email || session.customer_details?.email || "",
                        phone: metadata.customer_phone || "Sin teléfono",
                    },
                },
                final_price: (session.amount_total ?? 0) / 100,
                total: (session.amount_subtotal ?? 0) / 100,
                discount_applied: (session.total_details?.amount_discount ?? 0) > 0,
                pickup_date: metadata.pickup_date_key,
                pickup_hour: metadata.pickup_time || "Por confirmar",
                pickup_person_name: metadata.pickup_person || name,
                comments: incomplete
                    ? "Pedido recuperado de Stripe: confirmar con el cliente teléfono, quién recoge y comentarios."
                    : commentsFromMetadata(metadata),
                completed: false,
                datetime_ordered: formatInTimeZone(session.created * 1000, STORE_TZ, "yyyy-MM-dd HH:mm:ss zzz"),
                session_id: sessionId,
                order_items: { create: items },
            },
            include,
        });
    } catch (err) {
        // The webhook and /success raced and the other one saved it first.
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
            const saved = await findOrder(sessionId);
            if (saved) return { status: "saved", order: saved };
        }
        throw err;
    }

    // The bakery has to contact this customer anyway, and the comment above is a note for staff.
    if (incomplete) return { status: "saved", order };

    try {
        await sendOrderEmail(order);
    } catch (err) {
        // The order is what matters; a failed email must not look like a failed order.
        console.error(`Order ${order.order_id} saved, but its confirmation email failed:`, err);
    }

    return { status: "saved", order };
}
