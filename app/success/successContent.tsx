'use client';
import { formatPickupDate } from "@/lib/pickupDates";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useCart } from "@/lib/CartContext";
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import PublicImage from "@/components/PublicImage";

import Spinner from "@/components/site/Spinner";
import StatusMessage from "@/components/site/StatusMessage";
import { btnPrimary, btnSecondary } from "@/lib/ui";

import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';

// Function to parse the date string
function parseDate(dateString: string) {
    // Extract the date part (yyyy-MM-dd)
    const datePart = dateString.split(' ')[0];

    // Parse the extracted date part
    const parsedDate = parse(datePart, 'yyyy-MM-dd', new Date());

    return parsedDate;
}

type Client = {
    client_id: string;
    name: string;
    email: string;
    phone: string;
};

type Order = {
    order_id: string;
    client_id: string;
    final_price: number;
    discount_applied: boolean;
    pickup_date: string;
    pickup_hour: string;
    pickup_person_name: string;
    comments: string | null;
    completed: boolean;
    datetime_ordered: string;
    total: number;
    session_id: string;
};

type OrderItem = {
    item_id: string;
    order_id: string;
    product_name: string;
    size: string;
    unit_price: number;
    quantity: number;
};

type OrderResponse = {
    order: Order;
    client: Client;
    items: OrderItem[];
};

async function fetchProductByName(name: string) {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_HOST}/api/getProductByName?productName=${encodeURIComponent(name)}`);
        if (!res.ok) return null;
        return await res.json();
    } catch (error) {
        console.error("Error fetching product by name:", error);
        return null;
    }
}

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
    fotos: string[];
    temporada: string;
    activo: boolean;
    en_venta: boolean;
    variaciones: ProductVariation[];
}

const SuccessContent = () => {
    const searchParams = useSearchParams();
    const session_id = searchParams.get('session_id');
    const { emptyCart } = useCart();
    const [order, setOrder] = useState<OrderResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        const fetchOrder = async () => {
            if (!session_id) {
                setLoading(false);
                setErrorMessage('No se ha recibido el ID de la sesión de pago');
                return;
            }

            try {
                // Verificar el estado del pago con Stripe
                const res = await fetch(`/api/stripe/verify`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ session_id }),
                });

                if (res.ok) {
                    const { payment_status } = await res.json();
                    if (payment_status === 'paid') {
                        // Consultar o guardar la orden en la base de datos
                        const orderRes = await fetch('/api/orders', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                session_id,
                                ...JSON.parse(localStorage.getItem('orderInfo') || '{}'),
                                products: JSON.parse(localStorage.getItem('cartItems') || '[]'),
                            }),
                        });

                        if (orderRes.ok) {
                            const result = await orderRes.json();
                            console.log('Order result:', result);
                            setOrder(result);
                            // send email
                            const emailResult = await fetch('/api/email', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                },
                                body: JSON.stringify({
                                    session_id,
                                    ...JSON.parse(localStorage.getItem('orderInfo') || '{}'),
                                    // The saved order's day/hour (bound to the payment) win over browser storage.
                                    formattedDate: result.order?.pickup_date,
                                    pickupTime: result.order?.pickup_hour,
                                    products: JSON.parse(localStorage.getItem('cartItems') || '[]'),
                                }),
                            });
                            localStorage.removeItem('orderInfo');
                            localStorage.removeItem('cartItems');
                            emptyCart();
                        } else {
                            setErrorMessage('Error al guardar el pedido');
                        }
                    } else {
                        setErrorMessage('El pago no se completó correctamente');
                    }
                } else {
                    setErrorMessage('Error al verificar el estado del pago, no existe la sesión de pago');
                    setLoading(false);
                }
            } catch (error) {
                console.error('Error fetching order:', error);
                setErrorMessage('Error al procesar el pedido');
            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [session_id]);

    const [productsData, setProductsData] = useState<{ [key: string]: Product }>({});
    useEffect(() => {
        // Fetch all unique product names when the component mounts

        if (!order) return;

        const fetchProducts = async () => {
            const uniqueProductNames = Array.from(new Set(order?.items.map(p => p.product_name)));
            const productDataMap: { [key: string]: Product } = {};

            for (const name of uniqueProductNames) {
                const product = await fetchProductByName(name);
                if (product) {
                    productDataMap[name] = product;
                }
            }

            setProductsData(productDataMap);
        };

        fetchProducts();
    }, [order]);

    if (loading) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-32 text-center">
                <Spinner label="Confirmando tu pago y generando el resumen…" />
                <p className="text-[13px] text-gray-400">No cierres esta ventana.</p>
            </div>
        );
    }

    if (!order) {
        return (
            <StatusMessage
                eyebrow="Algo salió mal"
                title="No pudimos confirmar tu pedido"
                message={<>{errorMessage}. Si ya se hizo el cargo, escríbenos por WhatsApp al <a className="font-medium text-mainRojo-200 underline-offset-2 hover:underline" href="https://wa.me/message/7YGGKVWI2T4UJ1" target="_blank" rel="noopener noreferrer">81 2001 6165</a> y lo resolvemos.</>}
                primary={{ label: "Volver al carrito", href: "/carrito" }}
                secondary={{ label: "Ir al inicio", href: "/" }}
            />
        );
    }

    const pickupDate = formatPickupDate(order.order.pickup_date, "EEEE d 'de' MMMM");
    const discountAmount = order.order.discount_applied ? order.order.total - order.order.final_price : 0;

    return (
        <div className="flex-1 bg-[#f5f5f7]">
            <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">

                {/* Completion feedback first: what happened and what comes next. */}
                <div className="text-center">
                    <span className="mx-auto flex h-16 w-16 animate-rise-in items-center justify-center rounded-full bg-[#1f9d55] text-white shadow-[0_8px_24px_rgba(31,157,85,0.35)] motion-reduce:animate-none">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="h-8 w-8" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                    </span>
                    <h1 className="mt-5 font-poppins text-[28px] font-bold leading-tight tracking-[-0.05em] text-gray-900 sm:text-[34px]">
                        ¡Gracias por tu compra, {order.client.name.split(' ')[0]}!
                    </h1>
                    <p className="mx-auto mt-2 max-w-md text-gray-500">
                        Recibimos tu pedido. Te enviamos la confirmación a <span className="font-medium text-gray-700">{order.client.email}</span> (revisa también spam).
                    </p>
                </div>

                {/* Pickup: the one thing they need to remember */}
                <section className="mt-8 rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:p-7" aria-labelledby="pickup-title">
                    <h2 id="pickup-title" className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mainRojo-200">Recoge tu pedido</h2>
                    <p className="mt-2 font-poppins text-2xl font-bold tracking-[-0.04em] text-gray-900 first-letter:uppercase">{pickupDate}</p>
                    <p className="font-poppins text-lg font-medium text-gray-700">{order.order.pickup_hour}</p>
                    <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-100 pt-5 text-sm sm:grid-cols-2">
                        <div>
                            <dt className="text-gray-500">Recoge</dt>
                            <dd className="mt-0.5 font-medium text-gray-900">{order.order.pickup_person_name}</dd>
                        </div>
                        <div>
                            <dt className="text-gray-500">Dónde</dt>
                            <dd className="mt-0.5 font-medium text-gray-900">Rio Mississippi Ote. 409, Del Valle, San Pedro</dd>
                        </div>
                        {order.order.comments && (
                            <div className="sm:col-span-2">
                                <dt className="text-gray-500">Comentarios</dt>
                                <dd className="mt-0.5 text-gray-900">{order.order.comments}</dd>
                            </div>
                        )}
                    </dl>
                </section>

                {/* Items + totals */}
                <section className="mt-6 rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:p-7" aria-labelledby="items-title">
                    <div className="flex items-baseline justify-between gap-3">
                        <h2 id="items-title" className="font-poppins text-xl font-bold tracking-[-0.04em] text-gray-900">Tu pedido</h2>
                        <p className="text-[13px] text-gray-500">
                            {format(parseDate(order.order.datetime_ordered), "d 'de' MMMM, yyyy", { locale: es })}
                        </p>
                    </div>
                    <ul className="mt-3 divide-y divide-gray-100">
                        {order?.items?.map((product) => {
                            const info = productsData[product.product_name];
                            const row = (
                                <>
                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#f5f5f7]">
                                        <PublicImage
                                            src={info?.fotos[0] || "/placeholder.svg"}
                                            alt=""
                                            fill
                                            className="object-cover"
                                            sizes="64px"
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-gray-900">{product.product_name}</p>
                                        <p className="text-sm text-gray-500">{product.size} · {product.quantity} × {formatCurrency(product.unit_price)}</p>
                                    </div>
                                    <p className="shrink-0 font-medium tabular-nums text-gray-900">{formatCurrency(product.unit_price * product.quantity)}</p>
                                </>
                            );
                            return (
                                <li key={product.item_id}>
                                    {info?.id ? (
                                        <Link href={`/productos/${info.id}`} className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-4 transition-colors hover:bg-gray-50">
                                            {row}
                                        </Link>
                                    ) : (
                                        <div className="flex items-center gap-4 py-4">{row}</div>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                    <dl className="mt-2 space-y-2 border-t border-gray-100 pt-4 text-[15px]">
                        <div className="flex justify-between">
                            <dt className="text-gray-600">Subtotal</dt>
                            <dd className="tabular-nums text-gray-900">{formatCurrency(order.order.total)}</dd>
                        </div>
                        {discountAmount > 0 && (
                            <div className="flex justify-between text-[#1f9d55]">
                                <dt>Descuento</dt>
                                <dd className="tabular-nums">−{formatCurrency(discountAmount)}</dd>
                            </div>
                        )}
                        <div className="flex items-baseline justify-between pt-1">
                            <dt className="font-poppins text-lg font-semibold text-gray-900">Total pagado</dt>
                            <dd className="font-poppins text-xl font-bold tabular-nums text-mainRojo-200">{formatCurrency(order.order.final_price)} <span className="text-xs font-medium text-gray-500">MXN</span></dd>
                        </div>
                    </dl>
                </section>

                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link href="/#productos" className={btnPrimary}>Seguir explorando</Link>
                    <Link href="/#nosotros" className={btnSecondary}>Cómo llegar a la tienda</Link>
                </div>
            </div>
        </div>
    );
};

export default SuccessContent;
