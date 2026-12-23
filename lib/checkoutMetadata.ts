/**
 * The whole order travels inside the Stripe Checkout session, so it can be saved from
 * Stripe alone, without anything from the customer's browser.
 */

/** Stripe allows 500 characters per metadata value; long comments are split across keys. */
const COMMENT_CHUNK = 450;
const MAX_COMMENT_CHUNKS = 10;
export const MAX_COMMENT_LENGTH = COMMENT_CHUNK * MAX_COMMENT_CHUNKS;

export type CheckoutDetails = {
    name: string;
    email: string;
    phone: string;
    pickupPerson: string;
    pickupDateKey: string;
    pickupTime: string;
    comments: string;
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Customer fields sent by /carrito, or null if one is missing or too long for the database. */
export function parseCustomerDetails(
    orderInfo: Record<string, unknown> | null | undefined
): Omit<CheckoutDetails, "pickupDateKey"> | null {
    const details = {
        name: text(orderInfo?.name),
        email: text(orderInfo?.email),
        phone: text(orderInfo?.phone),
        pickupPerson: text(orderInfo?.pickupPerson),
        pickupTime: text(orderInfo?.pickupTime),
        comments: text(orderInfo?.messageClient),
    };
    const { comments, phone, ...others } = details;
    if (!phone || phone.length > 50) return null;
    if (Object.values(others).some((value) => !value || value.length > 255)) return null;
    if (comments.length > MAX_COMMENT_LENGTH) return null;
    return details;
}

export function toCheckoutMetadata(details: CheckoutDetails): Record<string, string> {
    const metadata: Record<string, string> = {
        pickup_date_key: details.pickupDateKey,
        pickup_time: details.pickupTime,
        customer_name: details.name,
        customer_email: details.email,
        customer_phone: details.phone,
        pickup_person: details.pickupPerson,
    };
    for (let i = 0; i * COMMENT_CHUNK < details.comments.length; i++) {
        metadata[`comments_${i}`] = details.comments.slice(i * COMMENT_CHUNK, (i + 1) * COMMENT_CHUNK);
    }
    return metadata;
}

export function commentsFromMetadata(metadata: Record<string, string>): string {
    let comments = "";
    for (let i = 0; i < MAX_COMMENT_CHUNKS; i++) comments += metadata[`comments_${i}`] ?? "";
    return comments;
}
