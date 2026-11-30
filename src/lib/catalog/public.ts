import { cacheLife, cacheTag } from "next/cache";
import { effectivePrice } from "@/lib/pricing";
import { publicImageUrl } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import type { Catalog, CatalogProduct } from "./types";

export const CATALOG_TAG = "catalogo";

type RawProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  description: string | null;
  category_id: string;
  price_cop: number;
  offer_price_cop: number | null;
  offer_starts_at: string | null;
  offer_ends_at: string | null;
  stock: number;
  featured: boolean;
  created_at: string;
  product_images: { path: string; position: number; alt: string | null }[];
};

/**
 * Catálogo público: solo categorías y productos ACTIVOS (lo garantiza RLS). Se cachea unos minutos y
 * el panel lo invalida al guardar cambios (tag "catalogo"). Las ofertas se evalúan al refrescar la caché.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("minutes");

  const empty: Catalog = { available: false, categories: [], products: [] };
  const supabase = createPublicClient();
  if (!supabase) return empty;

  const [cats, prods] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, slug, name, brand, description, category_id, price_cop, offer_price_cop, offer_starts_at, offer_ends_at, stock, featured, created_at, product_images(path, position, alt)",
      )
      .order("created_at", { ascending: false }),
  ]);
  if (cats.error || prods.error) return empty;

  const categories = (cats.data ?? []) as { id: string; slug: string; name: string }[];
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  const now = new Date();

  const products: CatalogProduct[] = ((prods.data ?? []) as RawProduct[])
    // Si la categoría está oculta, sus productos tampoco se muestran.
    .filter((p) => slugById.has(p.category_id))
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      description: p.description,
      categoryId: p.category_id,
      categorySlug: slugById.get(p.category_id) ?? null,
      stock: p.stock,
      featured: p.featured,
      createdAt: p.created_at,
      images: [...p.product_images]
        .sort((a, b) => a.position - b.position)
        .flatMap((img) => {
          const url = publicImageUrl(img.path);
          return url ? [{ url, alt: img.alt ?? p.name }] : [];
        }),
      pricing: effectivePrice(p, now),
    }));

  return { available: true, categories, products };
}
