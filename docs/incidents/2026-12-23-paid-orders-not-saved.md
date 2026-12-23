# Incident: paid orders missing from the admin (payment in Stripe, no order in the database)

| | |
|---|---|
| **Date detected** | 2026-12-23 |
| **Impact** | 6 of 552 paid checkouts since May 2024 (about 1%) were charged but never saved as orders. The bakery could not see them in `/admin`, and no confirmation email was sent. |
| **Affected services** | Checkout → order saving. Stripe charged correctly, and saved orders were not affected. |
| **Recurring?** | Yes. The bakery had seen it before without knowing why. |
| **Status** | Fix in PR #4 (`fix/stripe-webhook-orders`). It is only active once merged **and** the live webhook is configured (see "Setup"). Update this row after the live test. |

---

## Symptoms

- A payment shows as **Succeeded** in Stripe, but there is no order in `/admin`, under any filter.
- The customer gets no confirmation email.
- The bakery finds out when the customer asks or arrives. In the case that exposed this, the order was found after its pickup window had already passed.

## Extent

All paid Checkout sessions in live Stripe were compared with `orders.session_id` on 2026-12-23: 552 paid, 546 saved, 6 missing.

| Paid on | Amount (MXN) |
|---|---|
| 2024-07-25 | 550 |
| 2025-02-11 | 210 |
| 2025-07-21 | 860 |
| 2025-12-05 | 140 |
| 2026-04-18 | 1,880 |
| 2026-12-19 | 1,020 |

Customer details are left out on purpose; look the payments up in Stripe by date and amount. We did not check whether the five older ones were delivered or refunded.

## Root cause

The order was saved **by the customer's browser**, after paying:

1. `/carrito` kept the customer's details and products in `localStorage`.
2. Stripe charged the card and redirected to `/success`.
3. `/success` read `localStorage` and called `/api/orders` to save the order, then `/api/email`.

If step 3 did not finish, the charge stayed and the order was lost, with no retry and no alert. Closing the tab, losing the connection, returning in a different browser, or a failed save would all cause it. We can't tell which one happened in each case, because nothing was recorded.

Stripe only held the pickup day and time (since 2026-12-11), so phone, pickup person and comments could not be recovered.

## Changes applied (2026-12-23)

| File | Change |
|---|---|
| `app/api/stripe/webhook/route.ts` | New. Stripe calls it when a checkout is paid. Verifies the signature and saves the order. Answers 500 on failure so Stripe retries. |
| `lib/saveOrder.ts` | New. The only place that creates store orders. Reads everything from Stripe, and is safe to call repeatedly or at the same time. Sends the email. |
| `lib/checkoutMetadata.ts` | New. Validates the customer's details and packs them into the Stripe session metadata **before** charging. |
| `lib/orderEmail.ts` | Email template moved here from `/api/email`. Customer text is now HTML-escaped, and SMTP has timeouts. |
| `app/api/stripe/session/route.js` | Stamps the whole order on the session. Rejects incomplete customer details with 400. |
| `app/api/orders/route.js` | Only takes `session_id`. Returns the saved order, or saves it if the webhook has not yet. |
| `app/success/successContent.tsx`, `app/carrito/page.tsx` | No longer pass the order through `localStorage`. |
| `app/api/email/route.ts` | Retired (410). It was public and let anyone send mail from the bakery's account. |

Also fixed along the way: the email showed a 10% discount as $0.10, and orders fully covered by a discount were treated as unpaid.

No database migration was needed.

## Considerations

- **One order per payment.** `orders.session_id` is unique. The webhook and `/success` can race; the loser returns the order the winner saved, and only the winner sends the email.
- **The email is attempted once.** If it fails, the order is kept and the error is logged, but the email is not resent.
- **Amounts come from Stripe**, not from the browser.
- **Payments not made by this store's checkout are ignored** (for example, payment links). They are recognized by the missing `pickup_date_key` metadata.
- **Sessions created before the fix** have no phone, pickup person or comments. They are saved with "Sin teléfono" and a staff note to contact the customer, and no email is sent.
- **Stripe metadata limits:** 500 characters per value. Comments are split across `comments_0`…`comments_9` and capped at 4,500 characters.
- **Customer name, email, phone and comments are now stored in Stripe** as session metadata.
- **Known issue, not fixed:** `/api/stripe/session` still charges the product prices sent by the browser, so they could be tampered with. They should be read from `variaciones` on the server.

## Setup (required)

1. Stripe, live mode → Webhooks → add a destination:
   - Scope **Your account**, payload style **Snapshot**
   - Event `checkout.session.completed`
   - URL `https://www.elpostre.com.mx/api/stripe/webhook`. **Keep the `www`**: the bare domain answers with a 308 redirect, and Stripe does not follow redirects.
2. Copy its signing secret (`whsec_…`) to Vercel → Environment Variables → `STRIPE_WEBHOOK_SECRET` (Production), and redeploy. If the secret is ever rolled in Stripe, do this again.
3. Test with a small real purchase, **closing the tab as soon as the payment goes through**. The order must appear in `/admin`, the email must arrive, and the webhook must show a 200. Then refund it.

## Verification

Tested end to end with Stripe test mode, a temporary local Postgres and a fake mail server:

- Paid without returning to the site: order saved with all its details.
- Webhook and `/success` called at the same time, twice each: one order, one email.
- Database failure during the webhook: 500, then saved correctly on retry, with no orphan clients.
- Discounts, long comments, invalid signature, unpaid sessions, pre-fix sessions and non-store payments.
- `next build` succeeds.

Not tested before merging: the cart and success screens in a browser, and the live webhook.

## If this happens again: runbook

1. **Get the pickup day first; it may be today.** In Stripe, open the payment's `checkout.session.completed` event and read the metadata: `pickup_date_key`, `pickup_time`, `customer_phone`, `pickup_person`, `comments_*`. Tell the bakery right away.
2. **Check the webhook's deliveries in Stripe** for that payment:
   - **No delivery:** the webhook is missing, disabled, in test mode, or not subscribed to the event.
   - **308:** the URL is missing `www`.
   - **400:** `STRIPE_WEBHOOK_SECRET` in Vercel does not match the webhook's signing secret.
   - **500:** the secret is missing, or saving failed. Look in the Vercel logs for `Could not save the order for paid session`.
   - **200 but no order:** look in the logs for `not saved:` and the reason.
3. **Fix the cause and resend the event from Stripe.** Resending is safe; it never duplicates an order.
4. **Look for others.** Compare paid Checkout sessions with `orders.session_id`. Use a temporary restricted Stripe key with only *Checkout Sessions: Read*, and delete it afterwards.
5. **Don't go back to saving orders from the browser.** `/success` is only a second path; the webhook is the one that guarantees the order.
