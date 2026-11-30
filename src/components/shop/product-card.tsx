import Image from "next/image";
import Link from "next/link";
import { CrownOrnament } from "@/components/brand/logo";
import type { EffectivePrice } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { Price } from "./price";

export type ProductCardData = {
  name: string;
  brand: string | null;
  image: { url: string; alt: string } | null;
  pricing: EffectivePrice;
  stock: number;
};

/** Tarjeta de producto. `href` null = vista previa (sin enlace). */
export function ProductCard({
  product,
  href,
}: {
  product: ProductCardData;
  href: string | null;
}) {
  const agotado = product.stock <= 0;
  const body = (
    <>
      <div className="from-rosa/30 via-marfil to-dorado/25 relative aspect-[4/5] overflow-hidden bg-gradient-to-br">
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={cn(
              "object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none",
              agotado && "opacity-60",
            )}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <CrownOrnament tone="onLight" className="w-24 opacity-40" />
          </span>
        )}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {product.pricing.discountPct !== null && !agotado ? (
            <span className="bg-chocolate text-marfil rounded-full px-3 py-1 text-xs font-medium tracking-wide">
              −{product.pricing.discountPct}%
            </span>
          ) : null}
          {agotado ? (
            <span className="bg-marfil text-chocolate rounded-full px-3 py-1 text-xs font-medium">
              Agotado
            </span>
          ) : null}
        </div>
      </div>
      <div className="p-4">
        {product.brand ? (
          <p className="text-chocolate/80 text-xs tracking-[0.18em] uppercase">
            {product.brand}
          </p>
        ) : null}
        <h3 className="mt-1 font-serif text-xl leading-snug">{product.name}</h3>
        <div className="mt-2">
          <Price pricing={product.pricing} />
        </div>
      </div>
    </>
  );

  const cls =
    "group border-dorado/40 block overflow-hidden rounded-3xl border bg-white/60 shadow-sm transition-all duration-300";
  return href ? (
    <Link
      href={href}
      className={cn(
        cls,
        "hover:border-dorado hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(87,56,46,0.45)] motion-reduce:transform-none",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
