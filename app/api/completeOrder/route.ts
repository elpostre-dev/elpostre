// app/api/orders/complete.ts
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
    const unauthorized = await requireAdminSession();
    if (unauthorized) return unauthorized;

    try {
        const { orderId } = await request.json();

        await prisma.orders.update({
            where: { order_id: orderId },
            data: { completed: true },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Error updating order:', error);
        return NextResponse.json({ error: 'Error updating order' }, { status: 500 });
    }
}
