import { formatCOP } from "@/lib/format";
import type { EffectivePrice } from "@/lib/pricing";
import { cn } from "@/lib/cn";

/** Precio con oferta: el precio normal tachado y el precio de hoy resaltado. */
export function Price({
  pricing,
  size = "md",
}: {
  pricing: EffectivePrice;
  size?: "md" | "lg";
}) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-2",
        size === "lg" ? "text-3xl" : "text-lg",
      )}
    >
      <strong className="font-semibold">{formatCOP(pricing.price)}</strong>
      {pricing.original !== null ? (
        <>
          <s className="text-chocolate/80 text-[0.8em]">
            <span className="sr-only">Precio normal </span>
            {formatCOP(pricing.original)}
          </s>
        </>
      ) : null}
    </p>
  );
}
