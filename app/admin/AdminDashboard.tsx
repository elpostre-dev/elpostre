'use client';

import Image from "next/image";
import NavBarAdmin from "@/components/NavBarAdmin";
import OrdersTable from "@/components/OrdersTable";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import ProductosAdmin from "@/components/ProductosAdmin";
import BlockedDatesAdmin from "@/components/admin/BlockedDatesAdmin";
import headerBg from "../../public/BEST SELLERS.png";

// Segmented control on the red header: white text with a little extra weight
// so it stays legible over the snowflake texture (vibrancy), active segment is
// a solid white "lifted" pill. Press feedback is instant on pointer-down.
const segment =
    "h-9 rounded-full font-poppins text-sm font-semibold tracking-[-0.01em] text-white/85 " +
    "transition-[background-color,color,box-shadow,transform] duration-200 ease-out " +
    "hover:text-white active:scale-[0.97] active:duration-100 motion-reduce:transform-none " +
    "focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-mainRojo-200 " +
    "data-[state=active]:bg-white data-[state=active]:text-mainRojo-200 " +
    "data-[state=active]:shadow-[0_1px_2px_rgba(0,0,0,0.08),0_4px_12px_rgba(0,0,0,0.12)]";

export default function AdminDashboard() {
    return (
        <main className="flex min-h-screen flex-col bg-white">
            <NavBarAdmin />

            <Tabs defaultValue="Ordenes" className="w-full">
                <header className="relative isolate overflow-hidden bg-mainRojo-200">
                    <Image
                        src={headerBg}
                        alt=""
                        fill
                        priority
                        sizes="100vw"
                        placeholder="blur"
                        className="pointer-events-none -z-10 select-none object-cover object-center"
                    />
                    {/* Soft bottom shade so the controls sit on a calmer surface */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-transparent to-black/10"
                    />

                    <div className="mx-auto w-full max-w-screen-xl px-4 pb-7 pt-10 sm:px-6 sm:pb-8 sm:pt-12">
                        <h1 className="font-poppins text-[28px] font-bold leading-[1.1] tracking-[-0.06em] text-white sm:text-[34px]">
                            Panel de administrador
                        </h1>
                        <p className="mt-1.5 text-sm font-medium tracking-[0.005em] text-white/80">
                            Pedidos en línea, catálogo de productos y días de recogida.
                        </p>

                        {/* Segmented control — translucent material over the image */}
                        <TabsList
                            className={
                                "mt-6 grid h-11 w-full max-w-md grid-cols-3 rounded-full p-1 " +
                                "bg-white/15 ring-1 ring-inset ring-white/25 backdrop-blur-md backdrop-saturate-150 " +
                                "[@media(prefers-reduced-transparency:reduce)]:bg-mainRojo-300 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none " +
                                "contrast-more:bg-mainRojo-300 contrast-more:ring-white"
                            }
                        >
                            <TabsTrigger value="Ordenes" className={segment}>Órdenes</TabsTrigger>
                            <TabsTrigger value="Productos" className={segment}>Productos</TabsTrigger>
                            <TabsTrigger value="Dias" className={segment}>Días</TabsTrigger>
                        </TabsList>
                    </div>
                </header>

                <TabsContent value="Ordenes" className="mt-0">
                    <OrdersTable />
                </TabsContent>

                <TabsContent value="Productos" className="mt-0">
                    <ProductosAdmin />
                </TabsContent>

                <TabsContent value="Dias" className="mt-0">
                    <BlockedDatesAdmin />
                </TabsContent>
            </Tabs>
        </main>
    );
}
