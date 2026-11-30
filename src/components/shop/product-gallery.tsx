"use client";

import Image from "next/image";
import { useState } from "react";
import { CrownOrnament } from "@/components/brand/logo";
import { cn } from "@/lib/cn";

export function ProductGallery({
  images,
  name,
}: {
  images: { url: string; alt: string }[];
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const current = images[index];
  return (
    <div>
      <div className="from-rosa/30 via-marfil to-dorado/25 border-dorado/40 relative aspect-[4/5] overflow-hidden rounded-3xl border bg-gradient-to-br">
        {current ? (
          <Image
            src={current.url}
            alt={current.alt || name}
            fill
            priority
            sizes="(min-width: 1024px) 40vw, 100vw"
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <CrownOrnament tone="onLight" className="w-40 opacity-40" />
          </span>
        )}
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {images.map((img, i) => (
            <li key={img.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1} de ${images.length}`}
                aria-current={i === index}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-2xl border-2",
                  i === index
                    ? "border-chocolate"
                    : "border-transparent opacity-80 hover:opacity-100",
                )}
              >
                <Image src={img.url} alt="" fill sizes="100px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
