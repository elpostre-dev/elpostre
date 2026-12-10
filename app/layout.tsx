import type { Metadata } from "next";
import { Inter, Poppins, Inria_Serif } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { CartProvider } from "@/lib/CartContext";
import { Suspense } from "react";
import NavigationProgress from "@/components/site/NavigationProgress";


const inter = Inter({ subsets: ["latin"] });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});
const inriaSerif = Inria_Serif({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-inria-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_HOST ? new URL(process.env.NEXT_PUBLIC_HOST) : undefined,
  // title: "Pastelería El Postre | Postres de alta calidad",
  title: {
    default: "Pastelería El Postre | Postres de alta calidad",
    template: "%s | Pastelería El Postre",
  },
  description: "Más de 20 años ofreciendo postres de calidad que nos destacan como una marca líder en la región.",
  openGraph: {
    title: "Pastelería El Postre | Postres de alta calidad",
    description: "Más de 20 años ofreciendo postres de calidad que nos destacan como una marca líder en la región.",
    type: "website",
    locale: "es_ES",
    url: process.env.NEXT_PUBLIC_HOST,
    siteName: "Pastelería El Postre",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <Script async src="https://t.contentsquare.net/uxa/36a85b97dc953.js" />
      </head>
      <CartProvider>
        <body className={`${inter.className} ${poppins.variable} ${inriaSerif.variable}`}>
          {/* useSearchParams needs a Suspense boundary in the root layout */}
          <Suspense fallback={null}>
            <NavigationProgress />
          </Suspense>
          {children}
        </body>
      </CartProvider>
    </html>
  );
}