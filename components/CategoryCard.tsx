import Link from "next/link";
import PublicImage from "./PublicImage";

export default function CategoryCard({
    name, href, imageUrl,
}: {
    name: string;
    href: string;
    imageUrl: string;
}) {
    return (
        <Link
            href={href}
            className="group flex w-full flex-col items-center rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mainRojo-200 focus-visible:ring-offset-4"
        >
            {/* Press feedback is instant (scale on :active); hover lift is gentle and reversible. */}
            <div className="relative w-full overflow-hidden rounded-[10px] bg-gray-100 shadow-sm transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-lg group-active:scale-[0.98] group-active:duration-100 motion-reduce:transform-none motion-reduce:transition-none" style={{ aspectRatio: '257 / 223' }}>
                <PublicImage
                    className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
                    src={imageUrl}
                    alt={name}
                    fill
                    sizes="(min-width: 1024px) 257px, 50vw"
                />
            </div>
            <span className="mt-3 text-center font-poppins text-base font-bold uppercase leading-tight tracking-[-0.07em] text-mainRojo-200 sm:text-xl">
                {name}
            </span>
        </Link>
    )
}
