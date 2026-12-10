'use client'

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { formatCurrency, cn } from '@/lib/utils';
import { focusRing } from '@/lib/ui';
import PublicImage from './PublicImage';

import { useCart } from '@/lib/CartContext';

const links = [
    { name: 'Productos', href: '/#productos' },
    { name: 'Nosotros', href: '/#nosotros' },
];

function BagIcon({ className }: { className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" className={className} aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
        </svg>
    );
}

export default function NavBar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [bump, setBump] = useState(false);
    const navRef = useRef<HTMLElement>(null);

    const pathname = usePathname();

    const { getTotal, getCartQuantity } = useCart();
    const total = getTotal();
    const quantity = getCartQuantity();

    // Route changed: close the menu. (Page-load feedback is global: components/site/NavigationProgress.)
    useEffect(() => {
        setIsMenuOpen(false);
    }, [pathname]);

    // Close the mobile menu on Escape or a tap outside the bar.
    useEffect(() => {
        if (!isMenuOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsMenuOpen(false);
        const onPointer = (e: PointerEvent) => {
            if (navRef.current && !navRef.current.contains(e.target as Node)) setIsMenuOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointer);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointer);
        };
    }, [isMenuOpen]);

    // Causal feedback: the cart pill bumps when something is added.
    const prevQuantity = useRef(quantity);
    useEffect(() => {
        if (quantity > prevQuantity.current) {
            setBump(true);
            const t = setTimeout(() => setBump(false), 450);
            prevQuantity.current = quantity;
            return () => clearTimeout(t);
        }
        prevQuantity.current = quantity;
    }, [quantity]);

    const cartLabel = quantity > 0
        ? `Carrito: ${quantity} ${quantity === 1 ? 'producto' : 'productos'}, ${formatCurrency(total)}`
        : 'Carrito vacío';

    const renderCartPill = () => (
        <Link
            href="/carrito"
            aria-label={cartLabel}
            className={cn(
                'inline-flex h-10 items-center gap-2 rounded-full border border-gray-300 bg-white/70 pl-3 pr-1.5 text-gray-800 transition-[transform,border-color,color] duration-200 ease-out hover:border-mainRojo-200 hover:text-mainRojo-200 active:scale-[0.96] active:duration-100 motion-reduce:transform-none',
                focusRing,
                bump && 'animate-cart-bump motion-reduce:animate-none',
            )}
        >
            <span className="relative">
                <BagIcon className="h-5 w-5" />
                {quantity > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mainRojo-200 px-1 text-[10px] font-semibold leading-none text-white">
                        {quantity}
                    </span>
                )}
            </span>
            <span className="rounded-full bg-gray-900/[0.06] px-2.5 py-1 font-poppins text-[13px] font-semibold tabular-nums tracking-[-0.01em]">
                {formatCurrency(total)}
            </span>
        </Link>
    );

    return (
        <nav ref={navRef} className="material-bar sticky top-0 z-30 border-b border-black/[0.06]">
            <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between px-4 sm:h-[67px] sm:px-6">
                <Link
                    href="/"
                    aria-label="El Postre — Inicio"
                    className={cn('rounded-md transition-opacity hover:opacity-80', focusRing)}
                >
                    <PublicImage plain src="/logos/logo_dorado.png" height={60} width={120} alt="El Postre" className="h-auto w-[104px] sm:w-[112px]" wrapperClassName="rounded" />
                </Link>

                {/* Desktop */}
                <ul className="hidden items-center gap-8 md:flex">
                    {links.map((link) => (
                        <li key={link.href}>
                            <Link
                                href={link.href}
                                className={cn(
                                    'link-underline-md relative font-poppins text-[15px] font-medium tracking-[-0.01em] text-gray-800 transition-colors hover:text-mainRojo-200',
                                    focusRing,
                                    'rounded-sm',
                                )}
                            >
                                {link.name}
                            </Link>
                        </li>
                    ))}
                    <li>
                        {renderCartPill()}
                    </li>
                </ul>

                {/* Mobile */}
                <div className="flex items-center gap-2 md:hidden">
                    {renderCartPill()}
                    <button
                        onClick={() => setIsMenuOpen((open) => !open)}
                        type="button"
                        className={cn(
                            'relative inline-flex h-11 w-11 items-center justify-center rounded-full text-gray-800 transition-[transform,background-color] duration-200 hover:bg-gray-900/[0.05] active:scale-[0.94] active:duration-100 motion-reduce:transform-none',
                            focusRing,
                        )}
                        aria-controls="navbar-menu"
                        aria-expanded={isMenuOpen}
                        aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                    >
                        {/* Two bars morph into an X: the icon hints at what the tap will do. */}
                        <span aria-hidden className={cn('absolute h-[1.75px] w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none', isMenuOpen ? 'rotate-45' : '-translate-y-[4px]')} />
                        <span aria-hidden className={cn('absolute h-[1.75px] w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none', isMenuOpen ? '-rotate-45' : 'translate-y-[4px]')} />
                    </button>
                </div>
            </div>

            {/* Mobile menu: grows from the bar it belongs to, and collapses back into it. */}
            <div
                id="navbar-menu"
                className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:hidden',
                    isMenuOpen ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0',
                )}
                aria-hidden={!isMenuOpen}
            >
                <ul className="overflow-hidden px-4">
                    {links.map((link, i) => (
                        <li key={link.href} className={cn(i === 0 && 'pt-1', i === links.length - 1 && 'pb-4')}>
                            <Link
                                href={link.href}
                                tabIndex={isMenuOpen ? 0 : -1}
                                onClick={() => setIsMenuOpen(false)}
                                className={cn(
                                    'flex min-h-12 items-center rounded-xl px-3 font-poppins text-lg font-semibold tracking-[-0.03em] text-gray-900 transition-[background-color,transform] duration-150 hover:bg-gray-900/[0.04] active:scale-[0.98] active:bg-gray-900/[0.06] motion-reduce:transform-none',
                                    focusRing,
                                )}
                            >
                                {link.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </nav>
    );
}
