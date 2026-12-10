'use client'

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

import NavBar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Contacto from "@/components/Contacto";
import CategoryCard from "@/components/CategoryCard";
// import PublicImage from "@/components/PublicImage"; // used by the hidden Nosotros / Tamaños sections below

import heroImg from "../public/landing/hero-navidad.jpg";
import iconRojo from "../public/landing/icon-rojo.png";
import logoRappi from "../public/landing/logo-rappi.png";
import logoUberEats from "../public/landing/logo-uber-eats.png";
import bestSellersBg from "../public/landing/best-sellers-bg.jpg";
import pastelMonosJengibre from "../public/landing/pastel-monos-jengibre.jpg";
import pastelCoposNieve from "../public/landing/pastel-copos-nieve.jpg";
import pastelNavideno from "../public/landing/pastel-navideno.jpg";

interface CategoryItem {
  id: number;
  nombre: string;
  slug: string;
  imagen_url: string | null;
  orden: number;
  visible: boolean;
}

const RAPPI_URL = "https://www.rappi.com.mx/restaurantes/1306704483-el-postre";
const UBER_EATS_URL =
  "https://www.ubereats.com/mx/store/pasteleria-el-postre/yfjJHoRHV7qMzMPdcR5wtw?srsltid=AY6E961Md3Lo9iZU8hvjpzdXjb4DJiCRfMr4kkECxkICg0mepXSDjnwq";

// Christmas bestsellers. Copy and photos come from the Figma design;
// each card links to the matching product in the DB (categoría Temporada).
const christmasBestsellers = [
  {
    productId: 65,
    nombre: "Pastel Monos de Jengibre",
    descripcion: "Pastel de vainilla con betún de chocolate, decorado con galletas de mantequilla",
    image: pastelMonosJengibre,
  },
  {
    productId: 66,
    nombre: "Pastel Monos de Copos de Nieve",
    descripcion: "Pastel de vainilla con betún de merengue, decorado con galletas de mantequilla",
    image: pastelCoposNieve,
  },
  {
    productId: 58,
    nombre: "Pastel Navideño",
    descripcion: "Pastel de vainilla con betún de chocolate, decorado con guirnalda de chocolate",
    image: pastelNavideno,
  },
];

// Shared heading style from the Figma (Poppins Bold 28 / -7% tracking).
const sectionTitle =
  "font-poppins text-[28px] font-bold leading-tight tracking-[-0.07em]";


export default function Home() {

  const [categoryItems, setCategoryItems] = useState<CategoryItem[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/categories");
        if (!res.ok) throw new Error("Failed to fetch categories");
        const data: CategoryItem[] = await res.json();
        setCategoryItems(data);
      } catch (error) {
        console.error("Error fetching categories:", error);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);


  return (
    <main className="flex min-h-screen flex-col">

      {/* NAVBAR */}
      <NavBar />


      {/* HERO */}
      <section className="relative flex h-[clamp(520px,45.5vw,656px)] items-center justify-center overflow-hidden bg-[#dedede] px-4">
        <Image
          src={heroImg}
          alt="Pasteles navideños de El Postre"
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          className="object-cover object-center"
        />

        {/* CTA card: light translucent material over the photo */}
        <div className="relative flex w-full max-w-[546px] animate-rise-in flex-col items-center rounded-[10px] bg-white/90 px-6 pb-10 pt-9 text-center shadow-[0_10px_40px_rgba(0,0,0,0.12)] backdrop-blur-sm motion-reduce:animate-none sm:pb-[42px] sm:pt-[41px]">
          <Image
            src={iconRojo}
            alt=""
            width={111}
            height={111}
            className="h-20 w-20 sm:h-[111px] sm:w-[111px]"
          />
          <h1 className="mt-4 max-w-[353px] font-inria text-[38px] font-bold leading-[1.05] tracking-[-0.05em] text-mainRojo-200 sm:mt-[18px] sm:text-[48px] sm:leading-[50px]">
            ¡Llegó la Navidad<br /> a El Postre!
          </h1>
          <Link
            href="/productos/categoria/temporada"
            className="relative mt-7 inline-flex h-[33px] w-[208px] items-center justify-center rounded-full bg-mainRojo-200 font-poppins text-[15px] tracking-[-0.05em] text-white transition-[transform,background-color] duration-200 ease-out after:absolute after:-inset-2 after:content-[''] hover:bg-mainRojo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainRojo-200 focus-visible:ring-offset-2 active:scale-[0.97] active:duration-100 motion-reduce:transform-none sm:mt-12"
          >
            Conoce el catálogo
          </Link>
        </div>
      </section>


      {/* PRODUCTOS (categorías) */}
      <section className="scroll-mt-20 bg-white px-4 pb-14 pt-10 sm:pt-12" id="productos">
        <h2 className={`${sectionTitle} text-center text-mainRojo-200`}>
          Productos
        </h2>

        <div className="mx-auto mt-10 grid w-full max-w-[1076px] grid-cols-2 gap-x-4 gap-y-8 sm:mt-14 sm:gap-y-12 lg:grid-cols-4">
          {categoryItems.map((item) => (
            <CategoryCard
              key={item.id}
              name={item.nombre}
              href={`/productos/categoria/${item.slug}`}
              imageUrl={item.imagen_url || "/placeholder.svg"}
            />
          ))}
        </div>
        {!categoriesLoading && categoryItems.length === 0 && (
          <p className="text-center text-mainRojo-200">No hay categorías disponibles por ahora.</p>
        )}
      </section>


      {/* RAPPI / UBER EATS */}
      <section className="bg-mainRojo-200 px-4 py-7 md:py-0">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center justify-center gap-5 md:h-32 md:flex-row md:justify-between md:gap-10">
          <p className="text-center font-poppins text-[28px] font-semibold leading-tight tracking-[-0.07em] text-white md:text-left lg:text-[40px] lg:leading-[41px]">
            Encuéntranos también en
          </p>
          <div className="flex items-center gap-10 lg:gap-[74px]">
            <a
              href={RAPPI_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Pide en Rappi"
              className="rounded-md transition-[transform,opacity] duration-200 ease-out hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-mainRojo-200 active:scale-[0.96] active:duration-100 motion-reduce:transform-none"
            >
              <Image src={logoRappi} alt="Rappi" className="h-10 w-auto lg:h-[54px]" sizes="127px" />
            </a>
            <a
              href={UBER_EATS_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Pide en Uber Eats"
              className="rounded-md transition-[transform,opacity] duration-200 ease-out hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-mainRojo-200 active:scale-[0.96] active:duration-100 motion-reduce:transform-none"
            >
              <Image src={logoUberEats} alt="Uber Eats" className="h-7 w-auto lg:h-10" sizes="245px" />
            </a>
          </div>
        </div>
      </section>


      {/* DIRECCION y CONTACTO — also the target of the "Nosotros" nav link */}
      <Contacto id="nosotros" />


      {/* Nosotros — hidden: no longer part of the Figma design (Dec 2026 redesign)
      <section className="pt-4 bg-mainAmarillo-200 items-center" id="nosotros">
        <div className="gap-16 items-center py-10 px-4 mx-auto max-w-screen-xl lg:grid lg:grid-cols-2 lg:px-6">
          <div className="text-gray-500 text-xl">
            <div className="w-full flex justify-center py-4">
              <div className="w-1/2 sm:w-1/2 md:w-1/2">
                <PublicImage
                  plain
                  src="/logos/logo_dorado.png"
                  alt="logo"
                  width={720}
                  height={360}
                  sizes="(min-width: 1024px) 360px, 50vw"
                  className="mb-3"
                  wrapperClassName="mb-3 rounded"
                />
              </div>
            </div>
            <p className="mb-4 text-lg md:text-base lg:text-lg font-light text-center">
              En la Pastelería El Postre contamos con más de veinte años de experiencia, satisfaciendo y endulzando los paladares de nuestros clientes. Nuestra prioridad es garantizar un excelente postre, utilizando ingredientes de la más alta calidad. Contamos con una amplia variedad de los más exquisitos pasteles, galletas y brownies. Esto nos ha llevado a ser una de las marcas más prestigiadas de nuestra región.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 my-8">
            <PublicImage className="w-full rounded-lg" src="/sucursal2.jpg" alt="sucursal" wrapperClassName="w-full rounded-lg" width={704} height={1024} sizes="50vw" />
            <PublicImage className="mt-4 w-full lg:mt-10 rounded-lg" src="/galletas.png" alt="galletas" wrapperClassName="mt-4 w-full lg:mt-10 rounded-lg" width={704} height={1024} sizes="50vw" />
          </div>
        </div>
      </section>
      */}


      {/* Tamaños de pasteles — hidden: no longer part of the Figma design (Dec 2026 redesign)
      <section className="w-full py-14 bg-mainRosa-100">
        <div className="container flex flex-col items-center justify-center gap-8 px-4 md:px-6">
          <div className="max-w-2xl lg:max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-mainRojo-100">Conoce nuestros tamaños de pasteles</h2>
            <p className="mt-2 text-lg text-gray-500">
              Contamos con una amplia variedad de tamaños de pasteles, desde individuales hasta pasteles para grandes eventos.
            </p>
          </div>
          <PublicImage src="/tamanios_pasteles.jpg" alt="Hero Image" width={1113} height={846} className="w-full max-w-3xl rounded-xl" wrapperClassName="w-full max-w-3xl rounded-xl" sizes="(min-width: 1024px) 768px, 100vw" />
        </div>
      </section>
      */}


      {/* BEST SELLERS — temporada navideña */}
      <section className="relative overflow-hidden bg-mainRojo-200 py-16 lg:min-h-[686px] lg:py-0">
        <Image
          src={bestSellersBg}
          alt=""
          fill
          sizes="100vw"
          className="pointer-events-none object-cover object-center"
        />

        <div className="relative">
          <h2 className={`mx-auto max-w-[557px] px-6 text-center font-poppins text-2xl font-bold leading-[1.2] tracking-[-0.07em] text-white sm:text-[28px] sm:leading-[31px] lg:pt-[55px]`}>
            Tú disfrutas las fiestas, nosotros nos encargamos de llevar El Postre
          </h2>

          {/* Native scroll-snap on small screens (real momentum), 3-up grid on desktop */}
          <div className="mt-10 flex snap-x snap-mandatory gap-[29px] overflow-x-auto scroll-px-6 px-6 pb-4 [scrollbar-width:none] lg:mt-[42px] lg:justify-center lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
            {christmasBestsellers.map((pastel) => (
              <Link
                key={pastel.productId}
                href={`/productos/${pastel.productId}`}
                className="group w-[78vw] max-w-[317px] shrink-0 snap-center rounded-[10px] bg-white p-[17px] pb-6 shadow-[0_8px_30px_rgba(0,0,0,0.12)] transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-[0_18px_44px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-mainRojo-200 active:scale-[0.98] active:duration-100 motion-reduce:transform-none lg:w-[317px]"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-[10px] bg-gray-100">
                  <Image
                    src={pastel.image}
                    alt={pastel.nombre}
                    fill
                    placeholder="blur"
                    sizes="(min-width: 1024px) 282px, 78vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
                  />
                </div>
                <h3 className="mt-3 font-poppins text-[15px] font-semibold leading-[31px] tracking-[-0.03em] text-black">
                  {pastel.nombre}
                </h3>
                <p className="font-poppins text-sm leading-[15px] tracking-[-0.03em] text-black">
                  {pastel.descripcion}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>


      {/* FOOTER */}
      <Footer />


    </main>
  );
}
