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

/** One plain address: the confirmation email's `to` would accept a comma-separated list. */
const SINGLE_EMAIL = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Customer fields sent by /carrito, or null if one is missing, invalid or too long for the database. */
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
    if (!SINGLE_EMAIL.test(details.email)) return null;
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
    const { comments } = details;
    for (let i = 0, start = 0; start < comments.length; i++) {
        let end = start + COMMENT_CHUNK;
        // Don't cut an emoji in half: move past its second half (still under Stripe's 500).
        if (/[\uD800-\uDBFF]/.test(comments.charAt(end - 1)) && /[\uDC00-\uDFFF]/.test(comments.charAt(end))) end++;
        metadata[`comments_${i}`] = comments.slice(start, end);
        start = end;
    }
    return metadata;
}

export function commentsFromMetadata(metadata: Record<string, string>): string {
    let comments = "";
    for (let i = 0; i < MAX_COMMENT_CHUNKS; i++) comments += metadata[`comments_${i}`] ?? "";
    return comments;
}
