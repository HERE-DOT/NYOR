"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { CatalogCategory, CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { ProductGrid } from "./product-grid";

type Sort = "novedades" | "precio-asc" | "precio-desc";

const chip =
  "inline-flex min-h-11 items-center rounded-full border px-5 text-sm tracking-[0.08em] uppercase transition-colors";

export function CatalogBrowser({
  categories,
  products,
}: {
  categories: CatalogCategory[];
  products: CatalogProduct[];
}) {
  const params = useSearchParams();
  const categoria = params.get("categoria") ?? "";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("novedades");
  const [soloOfertas, setSoloOfertas] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoria && p.categorySlug !== categoria) return false;
      if (soloOfertas && p.pricing.discountPct === null) return false;
      if (needle && !`${p.name} ${p.brand ?? ""}`.toLowerCase().includes(needle))
        return false;
      return true;
    });
    const byNew = (a: CatalogProduct, b: CatalogProduct) =>
      Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt);
    if (sort === "precio-asc")
      return list.sort((a, b) => a.pricing.price - b.pricing.price);
    if (sort === "precio-desc")
      return list.sort((a, b) => b.pricing.price - a.pricing.price);
    return list.sort(byNew);
  }, [products, categoria, query, sort, soloOfertas]);

  return (
    <div>
      <nav aria-label="Categorías" className="mb-8">
        <ul className="flex flex-wrap justify-center gap-3">
          <li>
            <Link
              href="/tienda"
              scroll={false}
              aria-current={categoria === "" ? "page" : undefined}
              className={cn(
                chip,
                categoria === ""
                  ? "bg-chocolate text-marfil border-chocolate"
                  : "border-dorado/60 hover:border-chocolate",
              )}
            >
              Todo
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/tienda?categoria=${c.slug}`}
                scroll={false}
                aria-current={categoria === c.slug ? "page" : undefined}
                className={cn(
                  chip,
                  categoria === c.slug
                    ? "bg-chocolate text-marfil border-chocolate"
                    : "border-dorado/60 hover:border-chocolate",
                )}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div
        className="mb-8 grid gap-3 sm:grid-cols-[1fr_13rem_auto] sm:items-center"
        role="search"
      >
        <label className="sr-only" htmlFor="buscar">
          Buscar productos
        </label>
        <input
          id="buscar"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre o marca"
          className="border-chocolate/30 placeholder:text-chocolate/75 min-h-11 rounded-full border bg-white/70 px-5"
        />
        <label className="sr-only" htmlFor="orden">
          Ordenar por
        </label>
        <select
          id="orden"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          className="border-chocolate/30 min-h-11 rounded-full border bg-white/70 px-5"
        >
          <option value="novedades">Novedades</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
        </select>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm">
          <input
            type="checkbox"
            checked={soloOfertas}
            onChange={(e) => setSoloOfertas(e.target.checked)}
            className="accent-chocolate size-5"
          />
          Solo ofertas
        </label>
      </div>

      <p aria-live="polite" className="text-chocolate/80 mb-5 text-sm">
        {visible.length === 1 ? "1 producto" : `${visible.length} productos`}
      </p>
      {visible.length === 0 ? (
        <p className="border-dorado/50 rounded-3xl border border-dashed p-10 text-center">
          No encontramos productos con esos filtros. Prueba con otra búsqueda o categoría.
        </p>
      ) : (
        <ProductGrid products={visible} />
      )}
    </div>
  );
}
