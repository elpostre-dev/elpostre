'use client'

import NavBar from "../../components/Navbar";
import { useCart } from "@/lib/CartContext";
import Footer from "@/components/Footer";
import Link from "next/link";

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import CartItemProduct from "@/components/CartItemProduct";
import StatusMessage from "@/components/site/StatusMessage";
import Spinner from "@/components/site/Spinner";
import { formatCurrency, cn } from "@/lib/utils";
import { btnGhost, btnPrimary, focusRing, inputBase, inputError, label as labelCls, titleXL } from "@/lib/ui";
import { useState, useEffect, useRef } from "react";

import { loadStripe } from "@stripe/stripe-js";

const asyncStripe = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '');

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import { Calendar } from "@/components/ui/calendar"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

import { Textarea } from "@/components/ui/textarea"

import { format } from "date-fns";
import { formatInTimeZone } from 'date-fns-tz'
import { es } from 'date-fns/locale'; // Importa el locale español


const horas = [
    // "11:00 AM - 12:00 PM",
    "12:00 PM - 1:00 PM",
    "1:00 PM - 2:00 PM",
    "2:00 PM - 3:00 PM",
    "3:00 PM - 4:00 PM",
    "4:00 PM - 5:00 PM",
    "5:00 PM - 6:00 PM",
    "6:00 PM - 7:00 PM",
];

const horasSabado = [
    // "11:00 AM - 12:00 PM",
    "12:00 PM - 1:00 PM",
    "1:00 PM - 2:00 PM",
    "2:00 PM - 3:00 PM",
    "3:00 PM - 4:00 PM",
    "4:00 PM - 5:00 PM",
    "5:00 PM - 6:00 PM",
];

const horasDomingo = [
    "12:00 PM - 1:00 PM",
    "1:00 PM - 2:00 PM",
    "2:00 PM - 3:00 PM",
];

function horasParaFecha(date?: Date) {
    if (date?.getDay() === 0) return horasDomingo;
    if (date?.getDay() === 6) return horasSabado;
    return horas;
}

function isPickupDateDisabled(date: Date) {
    const today = new Date();
    formatInTimeZone(today, 'America/Monterrey', 'yyyy-MM-dd HH:mm:ss zzz');

    const startDate = new Date();
    startDate.setDate(today.getDate());
    formatInTimeZone(startDate, 'America/Monterrey', 'yyyy-MM-dd HH:mm:ss zzz');

    const endDate = new Date();
    endDate.setDate(today.getDate() + 9);
    formatInTimeZone(endDate, 'America/Monterrey', 'yyyy-MM-dd HH:mm:ss zzz');

    const blockedDates = [
        new Date(today.getFullYear(), 11, 23), // December 23
        new Date(today.getFullYear(), 11, 24), // December 24
        new Date(today.getFullYear(), 11, 25), // December 25
        new Date(today.getFullYear(), 11, 26), // December 26
        new Date(today.getFullYear(), 11, 27), // December 27
        new Date(today.getFullYear(), 11, 28), // December 28
        new Date(today.getFullYear(), 11, 29), // December 29
        new Date(today.getFullYear(), 11, 30), // December 30
        new Date(today.getFullYear(), 11, 31), // December 31
        new Date(2026, 0, 1),   // January 1
        new Date(2026, 0, 2),   // January 2
        new Date(2026, 0, 3),   // January 3
        new Date(2026, 0, 4),   // January 4
        new Date(2026, 3, 2),   // April 2
        new Date(2026, 3, 3),   // April 3
        new Date(2026, 3, 4),   // April 4
        new Date(2026, 3, 5),   // April 5
    ];

    const isBlocked = blockedDates.some(
        (blockedDate) =>
            blockedDate.getDate() === date.getDate() &&
            blockedDate.getMonth() === date.getMonth() &&
            blockedDate.getFullYear() === date.getFullYear()
    );

    return date < startDate || date > endDate || isBlocked;
}

const validateEmail = (email: string) => {
    const expression = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
    return expression.test(String(email).toLowerCase());
};

const validatePhone = (phoneNum: string): boolean => {
    // Digits, spaces, parentheses and the plus sign; at least 7 digits.
    const isValid = /^[\d\s()+-]+$/.test(phoneNum);
    return isValid && phoneNum.replace(/[\s()+-]/g, '').length >= 7;
};

type FieldKey = 'name' | 'email' | 'phone' | 'pickupPerson' | 'date' | 'pickupTime';

function FieldError({ id, children }: { id: string; children?: string }) {
    if (!children) return null;
    return (
        <p id={id} className="mt-1.5 flex items-center gap-1 text-[13px] text-red-600">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
                <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
            </svg>
            {children}
        </p>
    );
}

const sectionCard = "rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:p-7";
const sectionTitle = "font-poppins text-xl font-bold tracking-[-0.04em] text-gray-900";


export default function Carrito() {

    const { getCart, emptyCart, getTotal, getCartQuantity, hydrated } = useCart();
    const cant = getCartQuantity();
    const cartItems = getCart();
    const total = getTotal();

    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [loadingFinalizarCompra, setLoadingFinalizarCompra] = useState(false);
    const [checkoutError, setCheckoutError] = useState('');
    const [discountActive, setDiscountActive] = useState(false);
    const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});

    // Codigo de descuento
    const [code, setCode] = useState('');
    const [message, setMessage] = useState('');
    const [discount, setDiscount] = useState(0);
    const [isCodeValid, setIsCodeValid] = useState(false);
    const [searchingDiscount, setSearchingDiscount] = useState(false);

    // Datos del cliente
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [pickupPerson, setPickupPerson] = useState('');
    const [date, setDate] = useState<Date>()
    const [pickupTime, setPickupTime] = useState('');
    const [messageClient, setMessageClient] = useState('');
    const [dateOpen, setDateOpen] = useState(false);

    const fieldRefs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({});

    // A pickup hour that doesn't exist on the newly chosen day (e.g. 6 PM on Sunday) is cleared.
    useEffect(() => {
        if (pickupTime && !horasParaFecha(date).includes(pickupTime)) setPickupTime('');
    }, [date, pickupTime]);

    const errors: Partial<Record<FieldKey, string>> = {
        name: name.trim() ? undefined : 'Escribe tu nombre.',
        email: !email.trim() ? 'Escribe tu correo.' : !validateEmail(email) ? 'Revisa el formato del correo.' : undefined,
        phone: !phone.trim() ? 'Escribe tu teléfono.' : !validatePhone(phone) ? 'Usa al menos 7 dígitos.' : undefined,
        pickupPerson: pickupPerson.trim() ? undefined : '¿Quién recogerá el pedido?',
        date: date ? undefined : 'Elige la fecha de recogida.',
        pickupTime: pickupTime ? undefined : 'Elige la hora de recogida.',
    };
    const order: FieldKey[] = ['name', 'email', 'phone', 'pickupPerson', 'date', 'pickupTime'];
    const showError = (k: FieldKey) => (submitAttempted || touched[k]) ? errors[k] : undefined;
    const touch = (k: FieldKey) => setTouched((t) => ({ ...t, [k]: true }));

    const validateCode = async () => {
        if (!code.trim() || searchingDiscount || isCodeValid) return;
        setSearchingDiscount(true);
        try {
            const response = await fetch(`/api/validate-discounts`, {
                method: "POST",
                body: JSON.stringify({ code: code })
            });

            if (response.ok) {
                const data = await response.json();
                setMessage(`Código válido. Descuento del ${data.percentage}% aplicado.`);
                setIsCodeValid(true);
                setDiscount(data.percentage / 100);
            } else {
                setMessage('Código inválido. Intenta de nuevo.');
                setIsCodeValid(false);
                setDiscount(0);
            }
        } catch (error) {
            console.log('error', error);
            setMessage('No pudimos validar el código. Revisa tu conexión.');
        } finally {
            setSearchingDiscount(false);
        }
    };

    const handleFinalizarCompra = async () => {
        if (loadingFinalizarCompra) return;
        setSubmitAttempted(true);
        setCheckoutError('');

        const firstInvalid = order.find((k) => errors[k]);
        if (firstInvalid) {
            const el = fieldRefs.current[firstInvalid];
            el?.focus({ preventScroll: true });
            el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
            return;
        }

        setLoadingFinalizarCompra(true);
        const temp_prods = cartItems.map((item) => {
            return {
                id: item.productId,
                nombre: item.nombre,
                cantidad: item.cantidad,
                precio: item.variacion.precio,
                tamanio: item.variacion.tamanio,
            }
        });

        const order_info = {
            total: total,
            name,
            email,
            phone,
            pickupPerson,
            formattedDate: date,
            pickupTime,
            messageClient,
            discount,
        }

        localStorage.setItem('orderInfo', JSON.stringify(order_info));
        localStorage.setItem('cartItems', JSON.stringify(temp_prods));

        try {
            const stripe = await asyncStripe;
            const res = await fetch(`/api/stripe/session`, {
                method: "POST",
                body: JSON.stringify({
                    products: temp_prods,
                    orderInfo: order_info,
                    code,
                })
            });

            if (!res.ok) throw new Error(`Stripe session failed (${res.status})`);

            const { sessionId } = await res.json();
            if (!stripe) throw new Error("Stripe is null");

            const { error } = await stripe.redirectToCheckout({ sessionId });
            if (error) throw new Error(error.message);
        } catch (err) {
            console.log("Stripe error", err);
            setCheckoutError('No pudimos abrir el pago. Intenta de nuevo; si el problema sigue, escríbenos por WhatsApp.');
            setLoadingFinalizarCompra(false);
        }
    }

    const finalTotal = discount > 0 ? total * (1 - discount) : total;
    const invalidCount = order.filter((k) => errors[k]).length;

    return (
        <main className="flex min-h-screen flex-col bg-[#f5f5f7]">

            <NavBar />

            <ToastContainer position="bottom-center" theme="light" newestOnTop limit={3} />

            {!hydrated ? (
                <div className="flex flex-1 items-center justify-center py-32">
                    <Spinner label="Cargando tu carrito…" />
                </div>
            ) : cartItems.length === 0 ? (
                <div className="flex flex-1 bg-white">
                    <StatusMessage
                        title="Tu carrito está vacío"
                        message="Descubre los pasteles, galletas y postres que tenemos para ti."
                        primary={{ label: "Explorar productos", href: "/#productos" }}
                    />
                </div>
            ) : (
                <div className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-8 sm:px-6 sm:pt-10">

                    <h1 className={titleXL}>Tu pedido</h1>
                    <p className="mt-1 text-gray-500">Pago en línea, para recoger en tienda.</p>

                    <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">

                        <div className="space-y-6">

                            {/* CARRITO */}
                            <section className={sectionCard} aria-labelledby="cart-title">
                                <div className="flex items-center justify-between gap-3">
                                    <h2 id="cart-title" className={sectionTitle}>
                                        Productos <span className="font-normal text-gray-400">({cant})</span>
                                    </h2>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <button type="button" className={cn(btnGhost, 'min-h-9 -mr-2 px-3 text-gray-500 hover:bg-red-50 hover:text-red-600')}>
                                                Vaciar carrito
                                            </button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md sm:rounded-2xl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle className="font-poppins tracking-[-0.03em]">¿Vaciar el carrito?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Se quitarán los {cant} productos. Esta acción no se puede deshacer.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel className="rounded-full">Cancelar</AlertDialogCancel>
                                                <AlertDialogAction className="rounded-full bg-red-600 hover:bg-red-700" onClick={emptyCart}>Vaciar</AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>

                                <ul className="mt-2 divide-y divide-gray-100">
                                    {cartItems.map((item, index) => (
                                        <CartItemProduct key={`${item.productId}-${item.variacion.tamanio}`} item={item} index={index} />
                                    ))}
                                </ul>

                                <Link href="/#productos" className={cn(btnGhost, 'mt-2 -ml-3 px-3')}>
                                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden><path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z" clipRule="evenodd" /></svg>
                                    Seguir comprando
                                </Link>
                            </section>

                            {/* INFORMACION DEL PEDIDO */}
                            <section className={sectionCard} aria-labelledby="info-title">
                                <h2 id="info-title" className={sectionTitle}>Datos para recoger</h2>
                                <p className="mt-1 text-sm text-gray-500">Te enviaremos la confirmación a tu correo.</p>

                                <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">

                                    {/* nombre */}
                                    <div>
                                        <label htmlFor="your_name" className={labelCls}>Nombre</label>
                                        <input
                                            ref={(el) => { fieldRefs.current.name = el; }}
                                            type="text"
                                            id="your_name"
                                            autoComplete="name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            onBlur={() => touch('name')}
                                            aria-invalid={!!showError('name')}
                                            aria-describedby={showError('name') ? 'err-name' : undefined}
                                            className={cn(inputBase, showError('name') && inputError)}
                                            placeholder="Tu nombre"
                                            required
                                        />
                                        <FieldError id="err-name">{showError('name')}</FieldError>
                                    </div>

                                    {/* email */}
                                    <div>
                                        <label htmlFor="your_email" className={labelCls}>Correo electrónico</label>
                                        <input
                                            ref={(el) => { fieldRefs.current.email = el; }}
                                            type="email"
                                            id="your_email"
                                            autoComplete="email"
                                            inputMode="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            onBlur={() => touch('email')}
                                            aria-invalid={!!showError('email')}
                                            aria-describedby={showError('email') ? 'err-email' : undefined}
                                            className={cn(inputBase, showError('email') && inputError)}
                                            placeholder="nombre@correo.com"
                                            required
                                        />
                                        <FieldError id="err-email">{showError('email')}</FieldError>
                                    </div>

                                    {/* Número de teléfono */}
                                    <div>
                                        <label htmlFor="phone" className={labelCls}>Teléfono</label>
                                        <input
                                            ref={(el) => { fieldRefs.current.phone = el; }}
                                            type="tel"
                                            id="phone"
                                            autoComplete="tel"
                                            inputMode="tel"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            onBlur={() => touch('phone')}
                                            aria-invalid={!!showError('phone')}
                                            aria-describedby={showError('phone') ? 'err-phone' : undefined}
                                            className={cn(inputBase, showError('phone') && inputError)}
                                            placeholder="81 1234 5678"
                                            required
                                        />
                                        <FieldError id="err-phone">{showError('phone')}</FieldError>
                                    </div>

                                    {/* persona que recoge */}
                                    <div>
                                        <label htmlFor="pickupPerson" className={labelCls}>Persona que recoge</label>
                                        <input
                                            ref={(el) => { fieldRefs.current.pickupPerson = el; }}
                                            type="text"
                                            id="pickupPerson"
                                            autoComplete="off"
                                            value={pickupPerson}
                                            onChange={(e) => setPickupPerson(e.target.value)}
                                            onBlur={() => touch('pickupPerson')}
                                            aria-invalid={!!showError('pickupPerson')}
                                            aria-describedby={showError('pickupPerson') ? 'err-pickup' : undefined}
                                            className={cn(inputBase, showError('pickupPerson') && inputError)}
                                            placeholder="Nombre de quien recoge"
                                            required
                                        />
                                        {name && !pickupPerson && (
                                            <button
                                                type="button"
                                                onClick={() => setPickupPerson(name)}
                                                className="mt-1.5 rounded text-[13px] font-medium text-mainRojo-200 hover:underline"
                                            >
                                                Recojo yo ({name})
                                            </button>
                                        )}
                                        <FieldError id="err-pickup">{showError('pickupPerson')}</FieldError>
                                    </div>

                                    {/* pickup date */}
                                    <div>
                                        <span id="pickupDate-label" className={labelCls}>Fecha de recogida</span>
                                        <Popover open={dateOpen} onOpenChange={(open) => { setDateOpen(open); if (!open) touch('date'); }}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    ref={(el) => { fieldRefs.current.date = el; }}
                                                    type="button"
                                                    aria-labelledby="pickupDate-label"
                                                    aria-describedby={showError('date') ? 'err-date' : undefined}
                                                    className={cn(
                                                        inputBase,
                                                        'flex items-center gap-2 text-left',
                                                        !date && 'text-gray-400',
                                                        showError('date') && inputError
                                                    )}
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.6" stroke="currentColor" className="h-4 w-4 shrink-0 text-gray-500" aria-hidden>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
                                                    </svg>
                                                    <span className="first-letter:uppercase">
                                                        {date ? format(date, "EEEE d 'de' MMMM", { locale: es }) : 'Selecciona fecha'}
                                                    </span>
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto rounded-2xl p-0" align="start">
                                                <Calendar
                                                    mode="single"
                                                    locale={es}
                                                    selected={date}
                                                    onSelect={(d) => { setDate(d); if (d) setDateOpen(false); }}
                                                    disabled={isPickupDateDisabled}
                                                    initialFocus
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        <FieldError id="err-date">{showError('date')}</FieldError>
                                    </div>

                                    {/* pickup time */}
                                    <div>
                                        <span id="pickupTime-label" className={labelCls}>Hora de recogida</span>
                                        <Select
                                            value={pickupTime}
                                            onValueChange={value => setPickupTime(value)}
                                            onOpenChange={(open) => { if (!open) touch('pickupTime'); }}
                                        >
                                            <SelectTrigger
                                                ref={(el) => { fieldRefs.current.pickupTime = el; }}
                                                aria-labelledby="pickupTime-label"
                                                aria-describedby={showError('pickupTime') ? 'err-time' : undefined}
                                                className={cn(
                                                    inputBase,
                                                    'flex h-auto items-center justify-between text-left ring-offset-0 focus:ring-offset-0',
                                                    !pickupTime && 'text-gray-400',
                                                    showError('pickupTime') && inputError
                                                )}
                                            >
                                                <SelectValue placeholder={date ? "Selecciona hora" : "Primero elige la fecha"} />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectGroup>
                                                    {horasParaFecha(date).map((hora) => (
                                                        <SelectItem key={hora} value={hora} className="rounded-lg py-2.5">
                                                            {hora}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        <FieldError id="err-time">{showError('pickupTime')}</FieldError>
                                    </div>

                                </div>

                                {/* Comentarios */}
                                <div className="mt-5">
                                    <label htmlFor="comments" className={labelCls}>
                                        Comentarios <span className="font-normal text-gray-400">(opcional)</span>
                                    </label>
                                    <Textarea
                                        id="comments"
                                        value={messageClient}
                                        onChange={(e) => setMessageClient(e.target.value)}
                                        placeholder="Ej. mensaje para el pastel, alergias…"
                                        className={cn(inputBase, 'min-h-[96px]')}
                                    />
                                </div>
                            </section>
                        </div>

                        {/* RESUMEN */}
                        <aside className={cn(sectionCard, 'lg:sticky lg:top-24')} aria-labelledby="summary-title">
                            <h2 id="summary-title" className={sectionTitle}>Resumen</h2>

                            <dl className="mt-5 space-y-2.5 text-[15px]">
                                <div className="flex items-center justify-between">
                                    <dt className="text-gray-600">{cant} {cant > 1 ? "productos" : "producto"}</dt>
                                    <dd className="tabular-nums text-gray-900">{formatCurrency(total)}</dd>
                                </div>
                                {discount > 0 && (
                                    <div className="flex items-center justify-between text-[#1f9d55]">
                                        <dt>Descuento ({Math.round(discount * 100)}%)</dt>
                                        <dd className="tabular-nums">−{formatCurrency(total * discount)}</dd>
                                    </div>
                                )}
                                <div className="flex items-center justify-between">
                                    <dt className="text-gray-600">Entrega</dt>
                                    <dd className="text-gray-900">Recoger en tienda</dd>
                                </div>
                            </dl>

                            {/* DESCUENTO */}
                            <div className="mt-5 border-t border-gray-100 pt-5">
                                {discountActive ? (
                                    <form
                                        onSubmit={(e) => { e.preventDefault(); validateCode(); }}
                                    >
                                        <label htmlFor="discount" className={labelCls}>Código de descuento</label>
                                        <div className="flex gap-2">
                                            <input
                                                id="discount"
                                                type="text"
                                                autoCapitalize="characters"
                                                autoComplete="off"
                                                className={cn(inputBase, 'uppercase', isCodeValid && 'border-[#1f9d55] bg-[#1f9d55]/[0.04]')}
                                                placeholder="CÓDIGO"
                                                value={code}
                                                disabled={searchingDiscount || isCodeValid}
                                                onChange={(e) => { setCode(e.target.value); setMessage(''); }}
                                                autoFocus
                                            />
                                            <button
                                                type="submit"
                                                disabled={searchingDiscount || code.trim().length === 0 || isCodeValid}
                                                className={cn('inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white transition-[transform,background-color,opacity] duration-150 hover:bg-gray-700 active:scale-[0.97] disabled:opacity-40 motion-reduce:transform-none', focusRing)}
                                            >
                                                {searchingDiscount ? <Spinner size="sm" className="text-white" /> : isCodeValid ? 'Aplicado' : 'Aplicar'}
                                            </button>
                                        </div>
                                        {message && (
                                            <p role="status" className={cn('mt-2 text-[13px]', isCodeValid ? 'text-[#1f9d55]' : 'text-red-600')}>{message}</p>
                                        )}
                                    </form>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setDiscountActive(true)}
                                        className={cn(btnGhost, '-ml-3 min-h-9 px-3')}
                                    >
                                        Tengo un código de descuento
                                    </button>
                                )}
                            </div>

                            {/* TOTAL + PAGAR */}
                            <div className="mt-5 flex items-baseline justify-between border-t border-gray-100 pt-5">
                                <p className="font-poppins text-lg font-semibold text-gray-900">Total</p>
                                <p className="font-poppins text-2xl font-bold tabular-nums tracking-[-0.02em] text-mainRojo-200">
                                    {formatCurrency(finalTotal)}
                                    <span className="ml-1 text-xs font-medium text-gray-500">MXN</span>
                                </p>
                            </div>

                            {submitAttempted && invalidCount > 0 && (
                                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                                    Completa {invalidCount === 1 ? 'el campo marcado' : `los ${invalidCount} campos marcados`} para continuar.
                                </p>
                            )}
                            {checkoutError && (
                                <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{checkoutError}</p>
                            )}

                            <button
                                type="button"
                                onClick={handleFinalizarCompra}
                                disabled={loadingFinalizarCompra}
                                aria-busy={loadingFinalizarCompra}
                                className={cn(btnPrimary, 'mt-5 w-full min-h-[52px] text-base disabled:opacity-80')}
                            >
                                {loadingFinalizarCompra ? (
                                    <>
                                        <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                        Abriendo pago seguro…
                                    </>
                                ) : (
                                    'Continuar al pago'
                                )}
                            </button>
                            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-gray-500">
                                <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5" aria-hidden><path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd" /></svg>
                                Pago seguro con Stripe
                            </p>
                        </aside>

                    </div>
                </div>
            )}

            <Footer />

        </main >
    );
}
