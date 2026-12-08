# Incident: product images stopped loading (Supabase "Cached Egress Exceeded")

| | |
|---|---|
| **Date detected** | 2026-12-07 |
| **Impact** | All product and category images on elpostre.com.mx failed to load. Supabase returned HTTP 402 for every request from the project. |
| **Affected services** | Supabase Storage (images). Database is on Neon, so orders and checkout were not affected. |
| **Recurring?** | Yes. This had happened several times before. Each earlier "fix" ended up moving the problem between Vercel and Supabase. |
| **Status** | Code fix applied on 2026-12-07 (see below). Unblocking still needs the Supabase plan to be upgraded or the billing cycle to reset. |

---

## Symptoms

- Images on the storefront stopped loading. Cards showed the "Sin imagen" fallback or a spinner.
- The Supabase dashboard showed: **"Services restricted. Your projects are unable to serve requests as your organization has used up its quota."**
- On the Billing page: *"Fair Use Policy applies and your service is restricted… will respond with a 402 status code. You have exceeded your plan's quota (Cached Egress Exceeded)."*
- Reference: https://supabase.com/docs/guides/platform/billing-faq#fair-use-policy

## Usage at the time (billing cycle 09 Nov – 09 Dec 2026)

| Metric | Used | Free plan limit |
|---|---|---|
| **Cached Egress** | **9.33 GB (187%)** | 5 GB |
| Egress (uncached) | 0.642 GB | 5 GB |
| Storage size | 0.073 GB | 1 GB |
| Database size | 0.027 GB | 0.5 GB |

Cached egress ran at about **150–550 MB/day**, so the 5 GB free limit was used up in about 2 weeks. Storage is tiny (73 MB). The problem was how *often* files were downloaded and how big they were, not how many there were.

## Background: billing plans

- The Supabase organization **El-Postre** is on the **Free Plan**. The Vercel project is on **Hobby**. We believed both were on Pro.
- Supabase bills per **organization** and Vercel bills per **team**. If a Pro subscription exists, it is probably on a different org or team than the one that holds this project.
- On the Free plan, Supabase does not charge for extra usage. It **blocks the whole org** (402) until the next billing cycle. On Pro (~$25/mo, 250 GB cached egress), extra usage is billed instead. Supabase Pro also has a "spend cap" setting (on by default) that controls whether usage over the limit is billed or restricted.
- The Vercel Hobby plan has a monthly limit on image optimizations and only allows non-commercial use. An online store is commercial, so Vercel Pro is the correct plan.

## Root cause

The loop that kept bringing the problem back:

1. Storefront images used `next/image`, so Vercel resized them. On Vercel Hobby, the monthly image-optimization limit eventually ran out, and images broke.
2. **Commit `6d6a45e` (2026-04-17, "try to fix image errors")** changed `components/PublicImage.tsx` so that **every remote URL** was rendered with `unoptimized`. This bypassed Vercel's optimizer.
3. From then on, every visitor downloaded the **full-size original photo directly from Supabase** on every page view. There was no resizing and no CDN caching on our side.
4. Uploads (`app/api/uploadImage/route.ts`) stored camera originals as-is (often several MB each), with Supabase's default 1-hour cache header.
5. Result: Supabase cached egress went past the Free plan limit about every 2 weeks, which blocked the whole org.

This went against the "Image Limits Playbook" already in `AGENTS.md`, which says to avoid `unoptimized` on storefront images for exactly this reason.

## Changes applied (2026-12-07)

| File | Change |
|---|---|
| `components/PublicImage.tsx` | Supabase URLs (`*.supabase.co`) now go through `/_next/image` again. Only `/public` files and non-Supabase remote hosts skip the optimizer. Default `quality={85}`. |
| `next.config.mjs` | `minimumCacheTTL: 2678400` (31 days). `formats: ['image/webp']` (no AVIF, which would double the number of resized copies). Trimmed `deviceSizes: [640, 828, 1080, 1200, 1920]` and `imageSizes: [64, 128, 256, 384]` so Vercel makes fewer resized copies. |
| `app/api/uploadImage/route.ts` | New uploads are processed with `sharp`: EXIF auto-rotate, resized to fit within 2000×2000 px, converted to WebP at quality 85, and stored with `cacheControl: '31536000'` (1 year). The filename gets a random suffix to avoid collisions when several files are uploaded at once. Non-photo types (SVG/GIF) and processing failures fall back to the original file, saved **with its real extension** (e.g. `.svg`). |
| `components/PublicImage.tsx` (PR review follow-up) | URLs ending in `.svg` skip the optimizer. The optimizer rejects SVG by default, so uploaded SVGs would otherwise show "Sin imagen" on the storefront. Any SVG uploaded *before* this change has no extension and would still be rejected; re-upload it through the admin if one exists. |
| `package.json` | Added `sharp@^0.33.5`. |
| `AGENTS.md` | Added these rules to the "Image Limits Playbook". |

Verification:
- `tsc --noEmit` passes.
- `next lint` passes on the changed files.
- `npm run build` succeeds.
- In a synthetic test, a 4032×3024 photo (10.3 MB) became a 2000×1500 WebP (1.2 MB). This was a worst-case noise image; real photos shrink much more.

### Why this works

- Supabase now serves each photo to Vercel about **once per size variant per 31 days**, instead of once per visitor. Vercel's CDN serves everyone else.
- Fewer size variants plus a long cache keeps Vercel's image-optimization usage low, even on Hobby.
- Smaller files make every remaining Supabase download cheap.

### Effect on users and admin

- Image quality looks the same to visitors. Pages load faster, especially on mobile.
- The first view of a new photo at a new size waits a fraction of a second while Vercel resizes it.
- **Admin image changes still show up right away**, because every upload gets a new unique URL and all data APIs are `force-dynamic` / no-store.
  - **Don't overwrite a file in place** (same path) from the Supabase dashboard. The old version would keep being served from cache for up to 31 days. Always change photos through the admin.
- Full-resolution originals are no longer kept in Supabase. Keep your own originals elsewhere if you need them for print.
- Images uploaded before this change are still full-size in Supabase. That's fine now, because visitors go through Vercel's cache. A one-time script to shrink them is optional.

## Unblocking the current restriction

**Deploying the code fix does not lift the Supabase block.** While the org is restricted, Supabase also returns 402 to Vercel's optimizer, so images stay broken until one of the following happens:

1. **Upgrade the El-Postre org to Pro** (Billing → Change subscription plan). Restrictions lift within about an hour. *Recommended.*
2. **Move the project into an org that already has Pro**: Project Settings → General → Transfer project.
3. **Wait for the billing cycle to reset** on **2026-12-09**. Supabase notes there may be a short delay before restrictions are fully lifted.

## If this happens again: runbook

1. **Find out which service is failing.** Open an image URL directly in the browser.
   - A `402` from `*.supabase.co` means the Supabase quota is exceeded.
   - Errors from `/_next/image` mean the Vercel image limit is exceeded, or Supabase is blocked behind it.
2. **Check the plans.**
   - Supabase: the org badge next to the org name (FREE vs PRO) and Billing → Usage → Cached Egress.
   - Vercel: Team → Settings → Billing, and Usage → Image Optimization.
3. **Check the code hasn't gone back to the old behavior.** `components/PublicImage.tsx` must not make Supabase URLs `unoptimized`. Also confirm `minimumCacheTTL` is still set in `next.config.mjs`.
4. **Don't fix Vercel's limit by bypassing the optimizer.** That pushes the load onto Supabase again (this incident). Upgrade Vercel instead, or reduce the number of resized copies (fewer `deviceSizes`, consistent `sizes` props).
5. **Long-term options if traffic grows a lot:** Supabase Pro (250 GB), or moving image storage to a host that doesn't charge for egress (e.g. Cloudflare R2 behind a CDN). Moving to AWS is **not** needed: it also charges for data transfer, so it wouldn't solve this.
