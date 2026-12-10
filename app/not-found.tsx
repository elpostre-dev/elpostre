'use client'

import NavBar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StatusMessage from "@/components/site/StatusMessage";

export default function NotFound() {
    return (
        <main className="flex min-h-screen flex-col bg-white">
            <NavBar />
            <StatusMessage
                eyebrow="Error 404"
                title="Esta página no existe"
                message="Puede que el enlace haya cambiado. Te llevamos de vuelta a lo dulce."
                primary={{ label: "Ver productos", href: "/#productos" }}
                secondary={{ label: "Volver al inicio", href: "/" }}
            />
            <Footer />
        </main>
    );
}
