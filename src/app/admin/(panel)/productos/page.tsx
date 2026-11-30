import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { adminButton } from "@/components/admin/styles";
import { Badge, SubmitButton, TextInput, Select } from "@/components/admin/ui";
import { adminCategories, adminProducts } from "@/lib/catalog/admin";
import { formatCOP } from "@/lib/format";
import { offerStatus } from "@/lib/pricing";
import { publicImageUrl } from "@/lib/supabase/config";
import { toggleProductActive } from "../../actions";

export const metadata: Metadata = { title: "Productos" };

type Search = { q?: string; categoria?: string; estado?: string };

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const { q = "", categoria = "", estado = "" } = await searchParams;
  const [all, categories] = await Promise.all([adminProducts(), adminCategories()]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const now = new Date();

  const needle = q.trim().toLowerCase();
  const products = all.filter((p) => {
    if (needle && !`${p.name} ${p.brand ?? ""}`.toLowerCase().includes(needle))
      return false;
    if (categoria && p.category_id !== categoria) return false;
    if (estado === "activos" && !p.active) return false;
    if (estado === "borradores" && p.active) return false;
    if (estado === "agotados" && p.stock > 0) return false;
    if (estado === "ofertas" && offerStatus(p, now) !== "active") return false;
    return true;
  });

  return (
    <>
      <PageHeader
        title="Productos"
        description={`${all.length} en total`}
        actions={
          <Link href="/admin/productos/nuevo" className={adminButton("primary")}>
            + Nuevo producto
          </Link>
        }
      />

      <form className="mb-6 grid gap-3 sm:grid-cols-[1fr_12rem_11rem_auto]" role="search">
        <TextInput
          name="q"
          defaultValue={q}
          placeholder="Buscar por nombre o marca"
          aria-label="Buscar"
        />
        <Select name="categoria" defaultValue={categoria} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select name="estado" defaultValue={estado} aria-label="Estado">
          <option value="">Todos</option>
          <option value="activos">Publicados</option>
          <option value="borradores">Borradores</option>
          <option value="agotados">Agotados</option>
          <option value="ofertas">Con oferta</option>
        </Select>
        <button type="submit" className={adminButton("ghost")}>
          Filtrar
        </button>
      </form>

      {products.length === 0 ? (
        <p className="border-chocolate/20 text-chocolate/80 rounded-3xl border border-dashed p-10 text-center">
          {all.length === 0
            ? "Todavía no hay productos. ¡Crea el primero!"
            : "Ningún producto coincide con el filtro."}
        </p>
      ) : (
        <ul className="space-y-3">
          {products.map((p) => {
            const first = p.product_images[0];
            const url = first ? publicImageUrl(first.path) : null;
            const status = offerStatus(p, now);
            return (
              <li
                key={p.id}
                className="border-chocolate/15 flex flex-wrap items-center gap-4 rounded-3xl border bg-white/70 p-3 pr-4 sm:flex-nowrap"
              >
                <Link
                  href={`/admin/productos/${p.id}`}
                  className="shrink-0"
                  aria-label={`Editar ${p.name}`}
                >
                  <span className="bg-marfil relative block size-20 overflow-hidden rounded-2xl">
                    {url ? (
                      <Image
                        src={url}
                        alt=""
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="text-chocolate/80 flex h-full items-center justify-center text-xs">
                        Sin foto
                      </span>
                    )}
                  </span>
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/productos/${p.id}`}
                    className="block truncate font-medium hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="text-chocolate/80 truncate text-sm">
                    {[p.brand, catName.get(p.category_id)].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-1 text-sm">
                    {status === "active" && p.offer_price_cop !== null ? (
                      <>
                        <s className="text-chocolate/80">{formatCOP(p.price_cop)}</s>{" "}
                        <strong>{formatCOP(p.offer_price_cop)}</strong>
                      </>
                    ) : (
                      <strong>{formatCOP(p.price_cop)}</strong>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={p.active ? "ok" : "off"}>
                    {p.active ? "Publicado" : "Borrador"}
                  </Badge>
                  {status === "active" ? <Badge tone="rosa">Oferta</Badge> : null}
                  {status === "scheduled" ? (
                    <Badge tone="neutral">Oferta programada</Badge>
                  ) : null}
                  <Badge tone={p.stock === 0 ? "warn" : "neutral"}>
                    {p.stock === 0 ? "Agotado" : `${p.stock} en stock`}
                  </Badge>
                </div>
                <form action={toggleProductActive}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="active" value={String(!p.active)} />
                  <SubmitButton tone="ghost" pendingText="…" className="min-h-10 px-4">
                    {p.active ? "Ocultar" : "Publicar"}
                  </SubmitButton>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
