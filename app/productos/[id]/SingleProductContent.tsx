'use client'

import React, { useEffect, useRef, useState } from 'react';
import Link from "next/link";
import PublicImage from "@/components/PublicImage";
import NavBar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { useCart } from '@/lib/CartContext';
import { Breadcrumbs } from '@/components/site/PageHeader';
import StatusMessage from '@/components/site/StatusMessage';
import { btnGhost, btnPrimary, btnSecondary, focusRing } from '@/lib/ui';
import { cn, formatCurrency } from '@/lib/utils';

interface ProductVariation {
    id: number;
    producto_id: number;
    tamanio: string;
    precio: number;
    personas: string;
}

interface Product {
    id: number;
    nombre: string;
    descripcion: string;
    categoria_id: number;
    categoria_nombre: string;
    categoria_slug?: string;
    fotos: string[];
    temporada: string;
    activo: boolean;
    en_venta: boolean;
    variaciones: ProductVariation[];
}

const MAX_QTY = 5;
const WHATSAPP_URL = 'https://wa.me/message/7YGGKVWI2T4UJ1';

function slugify(value: string) {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/**
 * Photo gallery: a native scroll-snap row (real momentum on touch, swipe between photos)
 * kept in sync with the thumbnails and dots.
 */
function Gallery({ fotos, nombre }: { fotos: string[]; nombre: string }) {
    const images = fotos.length ? fotos : ["/placeholder.svg"];
    const scroller = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);

    const onScroll = () => {
        const el = scroller.current;
        if (!el) return;
        const i = Math.round(el.scrollLeft / el.clientWidth);
        if (i !== index) setIndex(i);
    };

    const goTo = (i: number) => {
        const el = scroller.current;
        if (!el) return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
        setIndex(i);
    };

    return (
        <div className="w-full lg:sticky lg:top-24">
            <div className="relative overflow-hidden rounded-2xl bg-[#f5f5f7]">
                <div
                    ref={scroller}
                    onScroll={onScroll}
                    className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    aria-roledescription="carrusel"
                    aria-label={`Fotos de ${nombre}`}
                >
                    {images.map((foto, i) => (
                        <div
                            key={`${foto}-${i}`}
                            className="relative aspect-square w-full shrink-0 snap-center"
                            aria-roledescription="foto"
                            aria-label={`${i + 1} de ${images.length}`}
                        >
                            <PublicImage
                                src={foto}
                                alt={i === 0 ? nombre : `${nombre}, foto ${i + 1}`}
                                fill
                                priority={i === 0}
                                className="object-contain p-3 sm:p-5"
                                sizes="(min-width: 1024px) 560px, 100vw"
                            />
                        </div>
                    ))}
                </div>

                {images.length > 1 && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden" aria-hidden>
                        {images.map((_, i) => (
                            <span
                                key={i}
                                className={cn(
                                    'h-1.5 rounded-full bg-gray-900/30 transition-all duration-300',
                                    i === index ? 'w-4 bg-gray-900/70' : 'w-1.5'
                                )}
                            />
                        ))}
                    </div>
                )}
            </div>

            {images.length > 1 && (
                <div className="mt-4 hidden flex-wrap justify-center gap-3 lg:flex">
                    {images.map((foto, i) => (
                        <button
                            key={`${foto}-thumb-${i}`}
                            type="button"
                            onClick={() => goTo(i)}
                            aria-label={`Ver foto ${i + 1}`}
                            aria-current={i === index}
                            className={cn(
                                'relative h-20 w-20 overflow-hidden rounded-xl bg-[#f5f5f7] ring-2 ring-offset-2 transition-[box-shadow,transform] duration-200 active:scale-95 motion-reduce:transform-none',
                                i === index ? 'ring-mainRojo-200' : 'ring-transparent hover:ring-gray-300',
                                focusRing,
                            )}
                        >
                            <PublicImage src={foto} alt="" fill className="object-contain p-1" sizes="80px" />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function SingleProduct({ originalProduct }: { originalProduct: Product | null }) {
    const producto = originalProduct;

    const [selected, setSelected] = useState(0);
    const [cantidad, setCantidad] = useState(1);
    const [addedOpen, setAddedOpen] = useState(false);
    const [sizesOpen, setSizesOpen] = useState(false);

    // A different product (client navigation) starts from a clean selection.
    useEffect(() => {
        setSelected(0);
        setCantidad(1);
    }, [producto?.id]);

    const { addToCart } = useCart();

    if (!producto) {
        return (
            <main className="flex min-h-screen flex-col bg-white">
                <NavBar />
                <StatusMessage
                    eyebrow="Producto no encontrado"
                    title="Este postre ya no está disponible"
                    message="Puede que haya salido del catálogo. Descubre lo que tenemos hoy para ti."
                    primary={{ label: "Ver productos", href: "/#productos" }}
                    secondary={{ label: "Volver al inicio", href: "/" }}
                />
                <Footer />
            </main>
        );
    }

    const categoriaSlug = producto.categoria_slug || slugify(producto.categoria_nombre);
    const categoriaHref = `/productos/categoria/${categoriaSlug}`;
    const variacion = producto.variaciones[selected] ?? producto.variaciones[0];
    const precio = Number(variacion?.precio ?? 0);
    const hasPrice = precio > 0;
    const showSizeGuide = producto.categoria_id == 1 || producto.id == 37 || producto.id == 38;

    const handleAddToCart = () => {
        if (!variacion) return;
        addToCart({
            productId: Number(producto.id),
            nombre: producto.nombre,
            cantidad,
            photo: producto.fotos[0],
            variacion: {
                tamanio: variacion.tamanio,
                precio: variacion.precio,
                personas: variacion.personas,
            }
        });
        setAddedOpen(true);
    };

    return (
        <main className="flex min-h-screen flex-col bg-white">
            <NavBar />

            <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 sm:px-6 sm:pt-8">
                <Breadcrumbs
                    items={[
                        { label: "Inicio", href: "/" },
                        { label: "Productos", href: "/#productos" },
                        { label: producto.categoria_nombre, href: categoriaHref },
                        { label: producto.nombre },
                    ]}
                />
            </div>

            <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-start gap-8 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:pt-8">

                <Gallery fotos={producto.fotos} nombre={producto.nombre} />

                <div className="min-w-0">
                    <Link
                        href={categoriaHref}
                        className={cn('inline-flex rounded-full bg-mainRojo-200/[0.08] px-3 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-mainRojo-200 transition-colors hover:bg-mainRojo-200/[0.14]', focusRing)}
                    >
                        {producto.categoria_nombre}
                    </Link>

                    <h1 className="mt-3 font-poppins text-[30px] font-bold leading-[1.1] tracking-[-0.05em] text-gray-900 sm:text-[38px]">
                        {producto.nombre}
                    </h1>

                    {hasPrice && (
                        <p className="mt-3 font-poppins text-2xl font-semibold tabular-nums tracking-[-0.02em] text-mainRojo-200" aria-live="polite">
                            {formatCurrency(precio)}
                            <span className="ml-2 align-middle text-sm font-normal text-gray-500">MXN</span>
                        </p>
                    )}

                    {producto.descripcion && (
                        <p className="mt-5 text-[17px] leading-relaxed text-gray-600">{producto.descripcion}</p>
                    )}

                    {/* Tamaño */}
                    {producto.variaciones.length > 0 && (
                        <fieldset className="mt-8">
                            <div className="mb-3 flex items-baseline justify-between gap-4">
                                <legend className="font-poppins text-base font-semibold tracking-[-0.02em] text-gray-900">Tamaño</legend>
                                {showSizeGuide && (
                                    <button type="button" onClick={() => setSizesOpen(true)} className={cn(btnGhost, 'min-h-9 -mr-3 px-3')}>
                                        Guía de tamaños
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {producto.variaciones.map((v, i) => {
                                    const checked = i === selected;
                                    return (
                                        <label
                                            key={v.id ?? i}
                                            className={cn(
                                                'relative flex min-h-[64px] cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 transition-[border-color,box-shadow,transform,background-color] duration-150 active:scale-[0.985] motion-reduce:transform-none',
                                                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-mainRojo-200 has-[:focus-visible]:ring-offset-2',
                                                checked
                                                    ? 'border-mainRojo-200 bg-mainRojo-200/[0.04] shadow-[0_0_0_1px_theme(colors.mainRojo.200)]'
                                                    : 'border-gray-200 hover:border-gray-400'
                                            )}
                                        >
                                            <input
                                                type="radio"
                                                name="tamanio"
                                                value={i}
                                                checked={checked}
                                                onChange={() => setSelected(i)}
                                                className="sr-only"
                                            />
                                            <span className="min-w-0">
                                                <span className="block font-medium leading-tight text-gray-900">{v.tamanio}</span>
                                                {v.personas && <span className="mt-0.5 block text-[13px] text-gray-500">{v.personas}</span>}
                                            </span>
                                            {Number(v.precio) > 0 && (
                                                <span className="shrink-0 font-poppins text-sm font-semibold tabular-nums text-gray-900">
                                                    {formatCurrency(Number(v.precio))}
                                                </span>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </fieldset>
                    )}

                    {producto.en_venta ? (
                        <>
                            {/* Cantidad */}
                            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <p id="qty-label" className="font-poppins text-base font-semibold tracking-[-0.02em] text-gray-900">Cantidad</p>
                                    {hasPrice && (
                                        <p className="mt-0.5 text-sm text-gray-500 tabular-nums" aria-live="polite">
                                            Total {formatCurrency(precio * cantidad)}
                                        </p>
                                    )}
                                </div>
                                <div role="group" aria-labelledby="qty-label" className="flex items-center rounded-full border border-gray-300 bg-white p-1">
                                    <button
                                        type="button"
                                        onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                                        disabled={cantidad <= 1}
                                        aria-label="Quitar uno"
                                        className={cn('flex h-10 w-10 items-center justify-center rounded-full text-gray-800 transition-[transform,background-color] duration-150 hover:bg-gray-100 active:scale-90 disabled:opacity-30 motion-reduce:transform-none', focusRing)}
                                    >
                                        <svg className="h-4 w-4" viewBox="0 0 18 2" fill="none" aria-hidden><path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="M1 1h16" /></svg>
                                    </button>
                                    <output aria-live="polite" className="w-10 text-center font-poppins text-base font-semibold tabular-nums text-gray-900">
                                        {cantidad}
                                    </output>
                                    <button
                                        type="button"
                                        onClick={() => setCantidad((c) => Math.min(MAX_QTY, c + 1))}
                                        disabled={cantidad >= MAX_QTY}
                                        aria-label="Agregar uno"
                                        className={cn('flex h-10 w-10 items-center justify-center rounded-full text-gray-800 transition-[transform,background-color] duration-150 hover:bg-gray-100 active:scale-90 disabled:opacity-30 motion-reduce:transform-none', focusRing)}
                                    >
                                        <svg className="h-4 w-4" viewBox="0 0 18 18" fill="none" aria-hidden><path stroke="currentColor" strokeLinecap="round" strokeWidth="2" d="M9 1v16M1 9h16" /></svg>
                                    </button>
                                </div>
                            </div>

                            <button type="button" onClick={handleAddToCart} className={cn(btnPrimary, 'mt-6 w-full min-h-[52px] text-base')}>
                                Agregar al carrito
                                {hasPrice && <span className="font-normal opacity-80 tabular-nums">· {formatCurrency(precio * cantidad)}</span>}
                            </button>
                            <p className="mt-3 text-center text-[13px] text-gray-500">
                                Pedidos para recoger en tienda · San Pedro Garza García
                            </p>
                        </>
                    ) : (
                        <div className="mt-8 rounded-2xl bg-[#f5f5f7] p-5">
                            <p className="font-poppins font-semibold tracking-[-0.02em] text-gray-900">Disponible solo en tienda</p>
                            <p className="mt-1 text-sm leading-relaxed text-gray-600">
                                Este producto no se vende en línea. Visítanos o escríbenos por WhatsApp para apartarlo.
                            </p>
                            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={cn(btnPrimary, 'bg-[#128c7e] hover:bg-[#0f7a6e]')}>
                                    Escríbenos por WhatsApp
                                </a>
                                <Link href="/#nosotros" className={btnSecondary}>Cómo llegar</Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Confirmation after adding: what was added + the two natural next steps. */}
            <Dialog open={addedOpen} onOpenChange={setAddedOpen}>
                <DialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl p-5 sm:max-w-md sm:rounded-2xl">
                    <DialogHeader className="text-left">
                        <DialogTitle className="flex items-center gap-2 font-poppins tracking-[-0.03em]">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 text-[#1f9d55]" aria-hidden>
                                <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
                            </svg>
                            Agregado al carrito
                        </DialogTitle>
                        <DialogDescription className="sr-only">Resumen del producto que agregaste.</DialogDescription>
                    </DialogHeader>
                    <div className="mt-2 flex items-center gap-4 rounded-xl bg-[#f5f5f7] p-3">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-white">
                            <PublicImage src={producto.fotos[0] || "/placeholder.svg"} alt="" fill className="object-cover" sizes="80px" />
                        </div>
                        <div className="min-w-0 text-sm">
                            <p className="truncate font-poppins text-base font-semibold tracking-[-0.02em] text-gray-900">{producto.nombre}</p>
                            <p className="text-gray-600">{variacion?.tamanio} · {cantidad} {cantidad === 1 ? 'pieza' : 'piezas'}</p>
                            {hasPrice && <p className="mt-0.5 font-semibold tabular-nums text-gray-900">{formatCurrency(precio * cantidad)}</p>}
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
                        <Link href={categoriaHref} onClick={() => setAddedOpen(false)} className={cn(btnSecondary, 'flex-1')}>
                            Seguir comprando
                        </Link>
                        <Link href="/carrito" className={cn(btnPrimary, 'flex-1')}>
                            Ver carrito
                        </Link>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Size reference */}
            {showSizeGuide && (
                <Dialog open={sizesOpen} onOpenChange={setSizesOpen}>
                    <DialogContent className="max-h-[92vh] max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl p-4 sm:max-w-4xl sm:rounded-2xl sm:p-6">
                        <DialogHeader className="text-left">
                            <DialogTitle className="font-poppins tracking-[-0.03em]">Guía de tamaños</DialogTitle>
                            <DialogDescription>Referencia de tamaños para elegir el ideal para tu evento.</DialogDescription>
                        </DialogHeader>
                        <PublicImage
                            src={producto.categoria_id == 1 ? "/tamanios/tamanios_pasteles.jpg" : "/tamanios/tamanios_galletas.jpg"}
                            alt="Referencia de tamaños"
                            className="h-auto w-full rounded-xl object-contain"
                            wrapperClassName="w-full rounded-xl"
                            width={1200}
                            height={800}
                            sizes="95vw"
                        />
                    </DialogContent>
                </Dialog>
            )}

            <Footer />
        </main>
    );
};
