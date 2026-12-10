'use client';

import NavBarAdmin from "@/components/NavBarAdmin";
import OrdersTable from "@/components/OrdersTable";
import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";
import ProductosAdmin from "@/components/ProductosAdmin";

export default function AdminDashboard() {
    return (
        <main className="flex min-h-screen flex-col bg-white">
            <NavBarAdmin />
            <header className="mx-auto w-full max-w-screen-xl px-4 pt-8 sm:px-6">
                <h1 className="font-poppins text-[28px] font-bold tracking-[-0.06em] text-gray-900 sm:text-[32px]">
                    Panel de administrador
                </h1>
                <p className="mt-1 text-sm text-gray-500">Pedidos en línea y catálogo de productos.</p>
            </header>

            <Tabs defaultValue="Ordenes" className="w-full">
                <div className="mx-auto w-full max-w-screen-xl px-4 pt-6 sm:px-6">
                    {/* Segmented control */}
                    <TabsList className="grid h-11 w-full max-w-sm grid-cols-2 rounded-full bg-gray-900/[0.06] p-1">
                        <TabsTrigger value="Ordenes" className="h-9 rounded-full font-poppins text-sm font-medium data-[state=active]:shadow-sm">Órdenes</TabsTrigger>
                        <TabsTrigger value="Productos" className="h-9 rounded-full font-poppins text-sm font-medium data-[state=active]:shadow-sm">Productos</TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="Ordenes">
                    <OrdersTable />
                </TabsContent>

                <TabsContent value="Productos">
                    <ProductosAdmin />
                </TabsContent>
            </Tabs>
        </main>
    );
}
