import Stripe from 'stripe';
import { saveOrderFromSession } from '@/lib/saveOrder';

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

// Called by /success to show the order. Everything comes from Stripe, never from the browser;
// if the webhook already saved the order, this just returns it.
export const POST = async (request) => {
    const { session_id } = await request.json();

    if (typeof session_id !== 'string' || !session_id) {
        return new Response(JSON.stringify({ error: 'Missing session_id' }), { status: 400 });
    }

    try {
        const result = await saveOrderFromSession(stripe, session_id);
        if (result.status === 'unpaid') {
            return new Response(JSON.stringify({ error: 'Payment not completed' }), { status: 402 });
        }
        if (result.status === 'not_store_order') {
            return new Response(JSON.stringify({ error: 'Not a store order' }), { status: 422 });
        }

        const { clients, order_items, ...order } = result.order;
        return new Response(
            JSON.stringify({
                order: normalizeOrder(order),
                client: clients,
                items: order_items.map(normalizeOrderItem),
            }),
            { status: 200 }
        );
    } catch (err) {
        console.error('Error processing order:', err);
        return new Response(JSON.stringify({ error: 'Could not save order' }), { status: 500 });
    }
};
