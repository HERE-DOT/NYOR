import type { EffectivePrice } from "@/lib/pricing";

export type CatalogCategory = { id: string; slug: string; name: string };

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  description: string | null;
  categoryId: string;
  categorySlug: string | null;
  stock: number;
  featured: boolean;
  createdAt: string;
  images: { url: string; alt: string }[];
  pricing: EffectivePrice;
};

export type Catalog = {
  /** false si Supabase no está configurado o falló la lectura. */
  available: boolean;
  categories: CatalogCategory[];
  products: CatalogProduct[];
};

// ── Filas tal como vienen de la base (vista del panel) ──
export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  sort_order: number;
  active: boolean;
};

export type ProductImageRow = {
  id: string;
  product_id: string;
  path: string;
  position: number;
  alt: string | null;
};

export type ProductRow = {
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
  active: boolean;
  featured: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductWithImages = ProductRow & { product_images: ProductImageRow[] };
