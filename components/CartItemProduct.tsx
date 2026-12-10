import Link from "next/link";
import { CartItem } from "@/lib/CartContext";
import { cn, formatCurrency } from "@/lib/utils";
import { useCart } from "@/lib/CartContext";
import { focusRing } from "@/lib/ui";
import PublicImage from "./PublicImage";

import { toast } from 'react-toastify';

const MAX_QTY = 10;

const stepBtn = cn(
    'flex h-9 w-9 items-center justify-center rounded-full text-gray-800 transition-[transform,background-color] duration-150 hover:bg-gray-100 active:scale-90 disabled:opacity-30 motion-reduce:transform-none',
    focusRing,
);

/**
 * One line of the cart. Removing is instant and forgiving: a toast offers
 * "Deshacer" instead of asking for confirmation first.
 * (The page renders the single <ToastContainer />.)
 */
export default function CartItemProduct({ item, index }: { item: CartItem; index: number }) {

    const { editCartItem, removeCartItem, restoreCartItem } = useCart();

    const setQty = (cantidad: number) =>
        editCartItem(item.productId, item.variacion.tamanio, { cantidad });

    const handleRemoveItem = () => {
        const removed = { ...item };
        removeCartItem(item.productId, item.variacion.tamanio);
        toast(
            ({ closeToast }) => (
                <div className="flex w-full items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-gray-800">
                        <span className="font-semibold">{removed.nombre}</span> eliminado
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            restoreCartItem(removed, index);
                            closeToast?.();
                        }}
                        className="shrink-0 rounded-full px-3 py-1.5 font-semibold text-mainRojo-200 transition-colors hover:bg-mainRojo-200/10"
                    >
                        Deshacer
                    </button>
                </div>
            ),
            { autoClose: 5000, closeButton: false, hideProgressBar: true, closeOnClick: false }
        );
    };

    const lineTotal = item.variacion.precio * item.cantidad;

    return (
        <li className="flex gap-4 py-5 sm:gap-5">

            {/* photo */}
            <Link
                href={`/productos/${item.productId}`}
                className={cn('relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f5f5f7] sm:h-28 sm:w-28', focusRing)}
                aria-label={`Ver ${item.nombre}`}
            >
                <PublicImage
                    src={item.photo || "/placeholder.svg"}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="112px"
                />
            </Link>

            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <Link href={`/productos/${item.productId}`} className={cn('rounded font-poppins text-base font-semibold leading-snug tracking-[-0.02em] text-gray-900 hover:text-mainRojo-200', focusRing)}>
                            {item.nombre}
                        </Link>
                        <p className="mt-0.5 text-sm text-gray-500">
                            {item.variacion.tamanio}
                            {item.variacion.personas ? ` · ${item.variacion.personas}` : ''}
                        </p>
                        <p className="mt-0.5 text-sm tabular-nums text-gray-500">{formatCurrency(item.variacion.precio)} c/u</p>
                    </div>
                    <p className="shrink-0 font-poppins text-base font-semibold tabular-nums text-gray-900">
                        {formatCurrency(lineTotal)}
                    </p>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <div role="group" aria-label={`Cantidad de ${item.nombre}`} className="flex items-center rounded-full border border-gray-300 bg-white p-0.5">
                        <button
                            type="button"
                            onClick={() => setQty(item.cantidad - 1)}
                            disabled={item.cantidad <= 1}
                            aria-label="Quitar uno"
                            className={stepBtn}
                        >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 18 2" fill="none" aria-hidden><path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="M1 1h16" /></svg>
                        </button>
                        <output aria-live="polite" className="w-8 text-center text-sm font-semibold tabular-nums text-gray-900">
                            {item.cantidad}
                        </output>
                        <button
                            type="button"
                            onClick={() => setQty(item.cantidad + 1)}
                            disabled={item.cantidad >= MAX_QTY}
                            aria-label="Agregar uno"
                            className={stepBtn}
                        >
                            <svg className="h-3.5 w-3.5" viewBox="0 0 18 18" fill="none" aria-hidden><path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="M9 1v16M1 9h16" /></svg>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleRemoveItem}
                        aria-label={`Eliminar ${item.nombre}`}
                        className={cn('inline-flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-full px-2 sm:px-3 text-sm font-medium text-gray-500 transition-[color,background-color,transform] duration-150 hover:bg-red-50 hover:text-red-600 active:scale-95 motion-reduce:transform-none', focusRing)}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        <span className="hidden sm:inline" aria-hidden>Eliminar</span>
                    </button>
                </div>
            </div>
        </li>
    )
}
