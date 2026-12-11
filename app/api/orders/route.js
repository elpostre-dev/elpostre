import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { formatInTimeZone } from 'date-fns-tz';
import { isDateKey } from '@/lib/pickupDates';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const toNumber = (value) => {
    if (value && typeof value === 'object' && typeof value.toNumber === 'function') {
        return value.toNumber();
    }
    return value;
};

const normalizeOrder = (order) => ({
    order_id: order.order_id,
    client_id: order.client_id,
    final_price: toNumber(order.final_price),
    discount_applied: order.discount_applied,
    pickup_hour: order.pickup_hour,
    pickup_person_name: order.pickup_person_name,
    comments: order.comments,
    completed: order.completed,
    pickup_date: order.pickup_date,
    datetime_ordered: order.datetime_ordered,
    total: toNumber(order.total),
    session_id: order.session_id,
});

const normalizeOrderItem = (item) => ({
    ...item,
    unit_price: toNumber(item.unit_price),
});

export const POST = async (request) => {
    const body = await request.json();

    const {
        session_id,
        total,
        discount,
        name,
        email,
        phone,
        pickupPerson,
        formattedDate,
        pickupTime,
        messageClient,
        products,
    } = body;

    if (typeof session_id !== 'string' || !session_id) {
        return new Response(JSON.stringify({ error: 'Missing session_id' }), { status: 400 });
    }

    try {
        const existingOrder = await prisma.orders.findUnique({
            where: { session_id },
            include: {
                clients: true,
                order_items: true,
            },
        });

        if (existingOrder) {
            return new Response(
                JSON.stringify({
                    order: normalizeOrder(existingOrder),
                    client: existingOrder.clients,
                    items: existingOrder.order_items.map(normalizeOrderItem),
                }),
                { status: 200 }
            );
        }

        // Pickup day/hour come from the Stripe session, where /api/stripe/session stamped
        // the day it checked, never from browser storage. Also confirms the payment.
        const session = await stripe.checkout.sessions.retrieve(session_id);
        if (session.payment_status !== 'paid') {
            return new Response(JSON.stringify({ error: 'Payment not completed' }), { status: 402 });
        }
        const paidDateKey = session.metadata?.pickup_date_key;
        // Stored as the plain store-calendar day (`yyyy-MM-dd`) so it never shifts by time zone.
        // Sessions created before this check existed have no metadata; keep their client date.
        const pickupDate = isDateKey(paidDateKey) ? paidDateKey : formattedDate;
        const pickupHour = session.metadata?.pickup_time || pickupTime;

        const today = new Date();
        const newDate = formatInTimeZone(today, 'America/Monterrey', 'yyyy-MM-dd HH:mm:ss zzz');

        const createdOrder = await prisma.$transaction(async (tx) => {
            const createdClient = await tx.clients.create({
                data: {
                    name,
                    email,
                    phone,
                },
            });

            const order = await tx.orders.create({
                data: {
                    client_id: createdClient.client_id,
                    final_price: total * (1 - discount),
                    discount_applied: discount > 0,
                    pickup_date: pickupDate,
                    pickup_hour: pickupHour,
                    pickup_person_name: pickupPerson,
                    comments: messageClient,
                    completed: false,
                    datetime_ordered: newDate,
                    total,
                    session_id,
                },
            });

            await tx.order_items.createMany({
                data: products.map((product) => ({
                    order_id: order.order_id,
                    product_name: product.nombre,
                    size: product.tamanio,
                    unit_price: product.precio,
                    quantity: product.cantidad,
                })),
            });

            const items = await tx.order_items.findMany({
                where: { order_id: order.order_id },
                orderBy: { item_id: 'asc' },
            });

            return {
                order,
                client: createdClient,
                items,
            };
        });

        return new Response(
            JSON.stringify({
                order: normalizeOrder(createdOrder.order),
                client: createdOrder.client,
                items: createdOrder.items.map(normalizeOrderItem),
            }),
            { status: 200 }
        );
    } catch (err) {
        console.error('Error processing order:', err);
        return new Response(JSON.stringify({ error: err.message }), { status: 500 });
    }
};
