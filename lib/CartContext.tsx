'use client'

import React, { createContext, useCallback, useContext, useState, useEffect, ReactNode } from 'react';

interface Variacion {
    tamanio: string;
    precio: number;
    personas: string;
}

export interface CartItem {
    productId: number;
    nombre: string;
    cantidad: number;
    photo: string;
    variacion: Variacion;
}

interface CartContextType {
    cart: CartItem[];
    addToCart: (item: CartItem) => void;
    /** Puts an item back at a given position (used by "Deshacer" after removing). */
    restoreCartItem: (item: CartItem, index: number) => void;
    getCartQuantity: () => number;
    getCart: () => CartItem[];
    emptyCart: () => void;
    editCartItem: (productId: number, tamanio: string, changes: Partial<CartItem>) => void;
    removeCartItem: (productId: number, tamanio: string) => void;
    getTotal: () => number;
    /** True once the cart has been read from localStorage (avoid flashing an "empty cart"). */
    hydrated: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const sameLine = (a: CartItem, productId: number, tamanio: string) =>
    a.productId === productId && a.variacion.tamanio === tamanio;

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const loadedCart = JSON.parse(localStorage.getItem('cart') || '[]');
            setCart(Array.isArray(loadedCart) ? loadedCart : []);
        } catch {
            setCart([]);
        } finally {
            setHydrated(true);
        }
    }, []);

    // Single place that persists the cart, after it has been loaded.
    // Storage can be full or blocked (private mode, quotas): the in-memory cart keeps working.
    useEffect(() => {
        if (!hydrated) return;
        try {
            localStorage.setItem('cart', JSON.stringify(cart));
        } catch (error) {
            console.warn('No se pudo guardar el carrito en este navegador:', error);
        }
    }, [cart, hydrated]);

    // All updates are functional, so callbacks kept by toasts/timeouts never use a stale cart.
    const addToCart = useCallback((item: CartItem) => {
        setCart((prev) => {
            const i = prev.findIndex((x) => sameLine(x, item.productId, item.variacion.tamanio));
            if (i === -1) return [...prev, item];
            const next = [...prev];
            next[i] = { ...next[i], cantidad: next[i].cantidad + item.cantidad };
            return next;
        });
    }, []);

    const restoreCartItem = useCallback((item: CartItem, index: number) => {
        setCart((prev) => {
            if (prev.some((x) => sameLine(x, item.productId, item.variacion.tamanio))) return prev;
            const next = [...prev];
            next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
            return next;
        });
    }, []);

    const getCartQuantity = () => cart.reduce((acc, item) => acc + item.cantidad, 0);

    const getCart = () => cart;

    const emptyCart = useCallback(() => setCart([]), []);

    const editCartItem = useCallback((productId: number, tamanio: string, changes: Partial<CartItem>) => {
        setCart((prev) => prev.map((x) => (sameLine(x, productId, tamanio) ? { ...x, ...changes } : x)));
    }, []);

    const removeCartItem = useCallback((productId: number, tamanio: string) => {
        setCart((prev) => prev.filter((x) => !sameLine(x, productId, tamanio)));
    }, []);

    const getTotal = () => cart.reduce((acc, item) => acc + item.cantidad * item.variacion.precio, 0);

    return (
        <CartContext.Provider value={{ cart, addToCart, restoreCartItem, getCartQuantity, getCart, emptyCart, editCartItem, removeCartItem, getTotal, hydrated }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
