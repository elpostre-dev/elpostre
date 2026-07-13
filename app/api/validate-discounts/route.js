import { prisma } from "@/lib/prisma";


export const POST = async (request) => {
    const { code } = await request.json();

    try {
        const discount = await prisma.discount_codes.findUnique({
            where: { code },
            select: {
                active: true,
                percentage: true,
            },
        });

        if (discount && discount.active) {
            return new Response(JSON.stringify(discount), {
                status: 200,
                headers: {
                    'Content-Type': 'application/json'
                }
            });
        } else {
            return new Response("código no valido", { status: 400 });
        }
    } catch (error) {
        console.log(error);
        console.error('Error checking discount code:', error);
        return new Response(error.message, { status: 400 });
    }
}