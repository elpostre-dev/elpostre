# AGENTS.md

## Project Overview

**Pastelería El Postre** is the official website and online store for a local bakery based in Monterrey, Mexico. The site serves two main purposes: showcasing the bakery (story, products, location, hours, contact) and running a **pickup-only online store** powered by Stripe.

**Core user flows:**
- Browse products by category at `/productos` and sub-category pages (pasteles, galletas, pays, etc.)
- View individual product details at `/productos/[id]`
- Add products with size/quantity to a client-side cart and checkout via Stripe
- After successful payment, order is stored and a confirmation email is sent
- Admin staff review incoming orders at `/admin` (password-protected, no roles, just a simple auth check)

**Online store specifics:**
- All orders are **pickup only** — no shipping
- Customers select a pickup date and hour during checkout
- Orders can have a discount code applied (validated via `/api/validate-discounts`)
- Stripe Checkout session is created server-side; success is handled at `/success`
- Products have **variaciones** (size/price/serving combinations), stored separately in the DB

**Key domain concepts (in Spanish):**
- `productos` — bakery products with photos, category, season flag, and active status
- `variaciones` — size/price/servings options per product (e.g., "Chico - $250 - 6 personas")
- `categorias` — product categories (pasteles, galletas, brownies, pays, etc.)
- `orders` / `order_items` — customer orders and their line items
- `clients` — customer info collected at checkout (name, email, phone)
- `discount_codes` — percentage-based discount codes with active flag

---

## Environment

| Item | Value |
|------|-------|
| **Language** | TypeScript 5 |
| **Framework** | Next.js 14 (App Router) |
| **Runtime** | Node.js 22 |
| **Styling** | Tailwind CSS 3, shadcn/ui (Radix UI primitives) |
| **Database** | PostgreSQL (Neon) via Prisma ORM v6 (`@prisma/client`) |
| **Auth** | NextAuth 4 (admin dashboard only) |
| **Payments** | Stripe 15 (`stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`) |
| **Image storage** | Supabase Storage (`@supabase/supabase-js`) |
| **Email** | Nodemailer |
| **Cart state** | React Context (`lib/CartContext.tsx`) — client-side only, no persistence |
| **Data fetching** | SWR for client-side; Next.js fetch/server components for SSR |
| **UI utilities** | `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react` |
| **Date handling** | `date-fns`, `date-fns-tz` |
| **Carousel** | `embla-carousel-react` with autoplay |
| **Deployment** | Vercel — production domain: `elpostre.com.mx` |
| **Repo** | GitHub |

**Dev commands:**
```bash
nvm use 22      # required Node runtime
npm run dev     # start dev server
npm run build   # next build
npm run seed    # run DB seed script (node -r dotenv/config ./scripts/seed.js)
npm run lint    # eslint
npm run prisma:generate       # generate Prisma client
npm run prisma:pull           # introspect Neon schema
npm run prisma:migrate:deploy # apply committed migrations
```

---

## Key Architecture Decisions

- **Prisma v6 as default data layer** — use Prisma Client for DB access in app/server code. Use parameterized `prisma.$queryRaw` only for PostgreSQL-specific queries that Prisma query builders cannot express cleanly.
- **App Router only** — never use the Pages Router. All routes live under `app/`.
- **API routes for mutations and sensitive data** — client components use fetch to hit `/api/` routes. Do not expose DB credentials or Stripe secret keys to the client.
- **Cart is client-side only** — managed via React Context in `lib/CartContext.tsx`. Cart data is not persisted to the DB; it only gets saved to an order at checkout.
- **Images in Supabase Storage** — product photos are stored in Supabase and referenced as URLs in the `productos.fotos` column (a `text[]` array of URLs).
- **Server components by default** — use `"use client"` only when interactivity is needed (cart, modals, carousels, etc.).
- **shadcn/ui components** — reusable UI primitives are in `components/ui/`. These are Radix UI-based and styled with Tailwind. Do not replace them with custom HTML unless unavoidable.

### Image Limits Playbook (Vercel + Supabase)

- **Vercel transformation cap awareness** — public pages can use `next/image`, but keep rendered sizes stable (`width`/`height` + `sizes`) to reduce unique image transformations.
- **Supabase cached egress awareness** — avoid `unoptimized` for high-traffic storefront cards, because it can force downloading full-size originals directly from Supabase.
- **`PublicImage` routes Supabase URLs through the optimizer by default** — do not reintroduce a blanket "remote → unoptimized" bypass; it exhausted the Supabase Free cached-egress quota (402 errors, images stop loading). `next.config.mjs` sets a 31-day `minimumCacheTTL`, WebP only, and trimmed `deviceSizes`/`imageSizes` to limit Vercel transformations.
- **Uploads are resized server-side** — `/api/uploadImage` uses `sharp` to cap images at 2000px, convert to WebP, and set a 1-year `cacheControl`. Every upload gets a unique filename, so admin image changes are visible immediately; never overwrite an existing storage path in place (it would be served stale from cache).
- **Admin reliability priority** — admin product thumbnails should not depend on Vercel image transformations; prefer lazy-loaded fixed-size thumbnails with explicit loading/error states.
- **Lazy-load by interaction** — on `/admin`, fetch category products only when an accordion section is opened to prevent loading every thumbnail at once.
- **Error handling** — where images are operationally important (admin/product management), include visual fallback and retry so missing images are explicit, not silent.

---

## Database Schema

> Hosted on Neon (PostgreSQL). Accessed via Prisma Client.
>
> `prisma/schema.prisma` is the source of truth for tables, columns, relations, and DB-native types.
>
> Use Prisma migrations for schema changes (`npm run prisma:migrate:dev` locally, committed migrations deployed with `npm run prisma:migrate:deploy`).

### Core models

- `categorias` -> category catalog
- `productos` -> products shown on storefront/admin
- `variaciones` -> size/price/person servings for each product
- `clients` -> checkout customer profile
- `orders` -> top-level order record (pickup-only)
- `order_items` -> immutable line-item snapshot per order
- `discount_codes` -> active/inactive percentage discounts
- `users` -> admin login users (NextAuth credentials)

### Important data details

- `productos.fotos` is `String[]` (array of Supabase image URLs)
- money fields are `Decimal` in Prisma (`orders.final_price`, `orders.total`, `order_items.unit_price`, `variaciones.precio`)
- order date/time fields currently remain string columns (`pickup_date`, `datetime_ordered`) for compatibility with existing flows/reports

---

## Project Structure

```
.
├── app/
│   ├── admin/              # Admin order dashboard (password-protected)
│   ├── api/
│   │   ├── admin-data/     # Fetch orders for admin view
│   │   ├── auth/           # NextAuth (admin only)
│   │   ├── completeOrder/  # Mark order as completed
│   │   ├── email/          # Retired (410); emails are sent by lib/saveOrder
│   │   ├── getProductByName/
│   │   ├── getProductWithId/
│   │   ├── getProductsByCategory/
│   │   ├── orders/         # Create order record after payment
│   │   ├── products/       # List/manage products
│   │   ├── stripe/
│   │   │   ├── session/    # Create Stripe Checkout session
│   │   │   ├── verify/     # Verify payment and retrieve session data
│   │   │   └── webhook/    # Stripe calls this when a checkout is paid; saves the order
│   │   ├── updateProductWithId/
│   │   ├── uploadImage/    # Upload to Supabase Storage
│   │   └── validate-discounts/
│   ├── auth/
│   │   ├── signin/         # Admin login page
│   │   └── signout/
│   ├── carrito/            # Cart / checkout page
│   ├── nosotros/           # About / bakery story page
│   ├── productos/
│   │   ├── [id]/           # Single product detail page
│   │   ├── brownies/
│   │   ├── galletas/
│   │   ├── individuales/
│   │   ├── keto/
│   │   ├── muffins-panques/
│   │   ├── pasteles/
│   │   ├── pays/
│   │   └── temporada/      # Seasonal products
│   └── success/            # Post-payment success page
│
├── components/
│   ├── AdminContent.tsx    # Admin orders table and UI
│   ├── CartItemProduct.tsx # Individual cart item
│   ├── CategoryCard.tsx
│   ├── Contacto.tsx        # Contact/location section
│   ├── Footer.tsx
│   ├── Modal.tsx
│   ├── Navbar.tsx / NavBarAdmin.tsx
│   ├── OrdersTable.tsx / OrdersTableItem.tsx
│   ├── ProductCard.tsx
│   ├── ProductosAdmin.tsx / ProductosAdminItem.tsx
│   └── ui/                 # shadcn/ui components (do not modify structure)
│
├── data/
│   ├── categorias.ts       # Static category data
│   └── productos.ts        # Static product data (may be legacy)
│
├── lib/
│   ├── CartContext.tsx      # Global cart state (React Context)
│   ├── prisma.ts           # Shared Prisma client singleton
│   └── utils.ts            # Tailwind utility (cn), misc helpers
│
├── prisma/
│   ├── schema.prisma       # Prisma schema source of truth
│   └── migrations/         # Committed Prisma migrations
│
├── scripts/
│   ├── seed.js             # DB seed script
│   ├── categorias.js
│   ├── productos.js
│   └── migrateProductos.js
│
├── public/                 # Static images organized by category
│   ├── Pasteles/ Galletas/ Brownies/ ... (local fallback images)
│   └── logos/
│
└── types/
    ├── next-auth.d.ts      # NextAuth session type augmentation
    └── types.ts            # Shared app types
```

---

## Code Conventions

- **TypeScript everywhere** — avoid `any`. Some older API routes use `.js` (e.g., `orders/route.js`, `stripe/session/route.js`) — prefer `.ts` for any new files.
- **Prisma-first data access** — prefer Prisma Client queries/mutations. When raw SQL is required, use parameterized `prisma.$queryRaw`/`prisma.$executeRaw` and never interpolate user input into SQL strings.
- **shadcn/ui for UI components** — components in `components/ui/` are auto-generated shadcn components. Do not restructure them; extend by composing them.
- **Cart state from context** — always consume cart via `lib/CartContext.tsx`. Do not pass cart data as props through multiple layers.
- **Tailwind utility classes** — use `cn()` from `lib/utils.ts` (combines `clsx` + `tailwind-merge`) for conditional class merging.
- **Order snapshots** — when creating `order_items`, snapshot `product_name`, `size`, and `unit_price` from the cart at time of purchase. Do not reference live product data for historical orders.
- **Image URLs** — product images come from Supabase Storage as full URLs stored in `productos.fotos` (text array). The first element is typically the main/cover image.

---

## Payment & Order Flow

1. Customer builds cart → goes to `/carrito`
2. Selects pickup date, hour, person name, optional discount code, optional comments
3. POST to `/api/stripe/session` → creates a Stripe Checkout session with the whole order in its metadata (`lib/checkoutMetadata.ts`) → redirect to Stripe
4. After payment, `lib/saveOrder.ts` persists order + client + order_items from Stripe data and sends the confirmation email, once per `session_id`. Two callers, whichever arrives first:
   - `/api/stripe/webhook` (`checkout.session.completed`) — works even if the customer never returns to the site; Stripe retries on failure
   - `/success?session_id=...` → `/api/stripe/verify` → `/api/orders`
5. The live webhook endpoint must be `https://www.elpostre.com.mx/api/stripe/webhook` (the domain without `www` redirects, and Stripe does not follow redirects). Needs `STRIPE_WEBHOOK_SECRET` in Vercel
6. Admin views orders at `/admin` — can mark them as completed via `/api/completeOrder`

**Never save an order using data from the customer's browser after payment.** A closed tab used to mean a charge with no order; see `docs/incidents/2026-12-23-paid-orders-not-saved.md` for the cause, considerations and runbook.

---

## Admin Dashboard

- Located at `/admin` — protected by NextAuth session (credentials provider)
- Admin users are stored in the `users` table with bcrypt-hashed passwords
- No role system — any authenticated session has full admin access
- Shows incoming orders, allows marking as completed
- Has product management (view/update products, upload images to Supabase)
- `createSuperUser.js` at root is a script to manually create an admin user

---

## Boundaries

- **Never delete files** using `rm` or any destructive shell command.
- **Only run git commands when explicitly requested** — avoid autonomous branch/commit/push actions.
- **Never interpolate user input into SQL** — for unavoidable raw SQL, always use parameterized Prisma raw query APIs.
- **Never use the Pages Router** — this project is fully App Router.
- **Never expose Stripe secret keys or DB credentials to the client** — all sensitive operations go through server-side API routes.
- **Never modify files in `components/ui/`** without understanding they are shadcn-generated — prefer composing them rather than editing internals.