import { Suspense } from 'react';
import NavBar from "../../components/Navbar";
import Footer from "@/components/Footer";
import SuccessContent from './successContent';

export default function Success() {
    return (
        <main className="flex min-h-screen flex-col bg-white">
            {/* NAVBAR */}
            <NavBar />

            {/* HERO */}
            {/* <section className="flex flex-col items-center justify-center" style={{ height: 'auto' }}> */}
            <Suspense>
                <SuccessContent />
            </Suspense>
            {/* </section> */}

            {/* FOOTER */}
            <Footer />
        </main>
    );
}
