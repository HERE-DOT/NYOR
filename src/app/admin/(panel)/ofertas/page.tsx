import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { Badge, Card, ConfirmSubmit } from "@/components/admin/ui";
import { adminCategories, adminProducts } from "@/lib/catalog/admin";
import type { ProductWithImages } from "@/lib/catalog/types";
import { formatCOP } from "@/lib/format";
import { discountPercent, offerStatus } from "@/lib/pricing";
import { publicImageUrl } from "@/lib/supabase/config";
import { clearOffer } from "../../actions";
import { CategoryOfferForm, EditOfferForm, NewOfferForm } from "./offer-forms";

export const metadata: Metadata = { title: "Ofertas" };

const fmtDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("es-CO", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Bogota",
      }).format(new Date(iso))
    : null;

function OfferItem({
  p,
  status,
}: {
  p: ProductWithImages;
  status: "active" | "scheduled" | "expired";
}) {
  const first = p.product_images[0];
  const url = first ? publicImageUrl(first.path) : null;
  const offer = p.offer_price_cop ?? p.price_cop;
  const tone = { active: "ok", scheduled: "neutral", expired: "off" } as const;
  const label = {
    active: "Vigente",
    scheduled: "Programada",
    expired: "Vencida",
  } as const;
  return (
    <li className="border-chocolate/15 rounded-3xl border bg-white/70 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="bg-marfil relative block size-16 shrink-0 overflow-hidden rounded-2xl">
          {url ? (
            <Image src={url} alt="" fill sizes="64px" className="object-cover" />
          ) : null}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/productos/${p.id}`}
            className="block truncate font-medium hover:underline"
          >
            {p.name}
          </Link>
          <p className="text-sm">
            <s className="text-chocolate/80">{formatCOP(p.price_cop)}</s>{" "}
            <strong>{formatCOP(offer)}</strong>{" "}
            <span className="text-chocolate/80">
              (−{discountPercent(p.price_cop, offer)}%)
            </span>
          </p>
          <p className="text-chocolate/80 text-xs">
            {fmtDate(p.offer_starts_at)
              ? `Desde ${fmtDate(p.offer_starts_at)}`
              : "Desde ya"}{" "}
            ·{" "}
            {fmtDate(p.offer_ends_at)
              ? `hasta ${fmtDate(p.offer_ends_at)}`
              : "sin fecha de fin"}
          </p>
        </div>
        <Badge tone={tone[status]}>{label[status]}</Badge>
        <form action={clearOffer}>
          <input type="hidden" name="id" value={p.id} />
          <ConfirmSubmit
            message={`¿Quitar la oferta de «${p.name}»?`}
            className="min-h-10 px-4"
          >
            Quitar oferta
          </ConfirmSubmit>
        </form>
      </div>
      <details className="border-chocolate/10 mt-3 border-t pt-3">
        <summary className="cursor-pointer text-sm font-medium">Editar oferta</summary>
        <div className="mt-3">
          <EditOfferForm
            productId={p.id}
            defaults={{
              mode: "price",
              value: String(offer),
              start: p.offer_starts_at,
              end: p.offer_ends_at,
            }}
          />
        </div>
      </details>
    </li>
  );
}

export default async function OfertasPage() {
  const [products, categories] = await Promise.all([adminProducts(), adminCategories()]);
  const now = new Date();
  const withStatus = products.map((p) => ({ p, status: offerStatus(p, now) }));
  const groups = [
    { key: "active" as const, title: "Vigentes ahora" },
    { key: "scheduled" as const, title: "Programadas" },
    { key: "expired" as const, title: "Vencidas" },
  ];
  const sinOferta = withStatus
    .filter((x) => x.status === "none" || x.status === "expired")
    .map((x) => x.p);

  return (
    <>
      <PageHeader
        title="Ofertas"
        description="Descuentos por producto o por categoría completa, con fechas de inicio y fin opcionales (hora de Colombia)."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Nueva oferta" description="Para un producto.">
          {sinOferta.length === 0 ? (
            <p className="text-chocolate/80">
              No hay productos disponibles para ofertar.
            </p>
          ) : (
            <NewOfferForm products={sinOferta.map((p) => ({ id: p.id, name: p.name }))} />
          )}
        </Card>
        <Card
          title="Descuento por categoría"
          description="Reemplaza la oferta de todos los productos de la categoría."
        >
          {categories.length === 0 ? (
            <p className="text-chocolate/80">Crea una categoría primero.</p>
          ) : (
            <CategoryOfferForm categories={categories} />
          )}
        </Card>
      </div>

      <div className="mt-8 space-y-8">
        {groups.map((g) => {
          const items = withStatus.filter((x) => x.status === g.key);
          if (items.length === 0 && g.key !== "active") return null;
          return (
            <section key={g.key} aria-labelledby={`g-${g.key}`}>
              <h2 id={`g-${g.key}`} className="mb-3 font-serif text-2xl">
                {g.title}{" "}
                <span className="text-chocolate/80 text-base">({items.length})</span>
              </h2>
              {items.length === 0 ? (
                <p className="text-chocolate/80">No hay ofertas vigentes.</p>
              ) : (
                <ul className="space-y-3">
                  {items.map(({ p }) => (
                    <OfferItem key={p.id} p={p} status={g.key} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
