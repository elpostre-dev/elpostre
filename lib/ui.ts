/**
 * Shared interaction + visual tokens for the storefront, derived from the
 * Dec 2026 Figma landing (red #c53133, Poppins, 10px radii).
 *
 * Interaction rules baked in (Apple HIG / "Designing Fluid Interfaces"):
 * - Feedback on press, not release: `active:scale-[0.97]` with a 100ms transition.
 * - Only transform/opacity/colors animate; everything respects reduced motion.
 * - Visible keyboard focus everywhere (`focus-visible` ring in brand red).
 */

const press =
    "transition-[transform,background-color,color,border-color,box-shadow,opacity] duration-200 ease-out active:scale-[0.97] active:duration-100 motion-reduce:transform-none disabled:pointer-events-none disabled:opacity-50";

const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainRojo-200 focus-visible:ring-offset-2";

/** Main call to action (add to cart, pay). */
export const btnPrimary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-mainRojo-200 px-6 font-poppins text-[15px] font-semibold tracking-[-0.01em] text-white shadow-sm hover:bg-mainRojo-300 ${press} ${focusRing}`;

/** Secondary action next to a primary one. */
export const btnSecondary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-6 font-poppins text-[15px] font-medium tracking-[-0.01em] text-gray-800 hover:border-gray-400 hover:bg-gray-50 ${press} ${focusRing}`;

/** Low-emphasis inline action (text button). */
export const btnGhost = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 font-poppins text-sm font-medium text-mainRojo-200 hover:bg-mainRojo-200/[0.06] ${press} ${focusRing}`;

/** Square icon button (44×44 hit target). */
export const btnIcon = `inline-flex h-11 w-11 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 ${press} ${focusRing}`;

/** Text inputs / textareas. Error state is added with `inputError`. */
export const inputBase =
    "block w-full min-h-11 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-base text-gray-900 placeholder:text-gray-400 shadow-sm transition-[border-color,box-shadow] duration-150 focus:border-mainRojo-200 focus:outline-none focus:ring-4 focus:ring-mainRojo-200/15 sm:text-sm";

export const inputError =
    "border-red-500 focus:border-red-500 focus:ring-red-500/15";

/** Section / page titles (Figma: Poppins Bold, -7% tracking). */
export const titleXL =
    "font-poppins text-[28px] font-bold leading-tight tracking-[-0.06em] text-mainRojo-200 sm:text-[34px]";

export const titleL =
    "font-poppins text-xl font-bold leading-snug tracking-[-0.04em] text-gray-900 sm:text-2xl";

/** Field labels. */
export const label = "mb-1.5 block text-sm font-medium text-gray-800";

/** Interactive card (product tiles): gentle lift on hover, press-in on tap. */
export const cardInteractive = `group block overflow-hidden rounded-[10px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.06)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_2px_6px_rgba(0,0,0,0.06),0_18px_40px_rgba(0,0,0,0.12)] active:scale-[0.98] active:duration-100 motion-reduce:transform-none ${focusRing}`;

export { focusRing };
