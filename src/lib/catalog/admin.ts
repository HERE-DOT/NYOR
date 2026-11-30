import "server-only";
import { connection } from "next/server";
import { supabaseConfig } from "@/lib/supabase/config";
import { createSessionClient } from "@/lib/supabase/server";
import type { CategoryRow, ProductWithImages } from "./types";

const PRODUCT_COLUMNS =
  "id, slug, name, brand, description, category_id, price_cop, offer_price_cop, offer_starts_at, offer_ends_at, stock, active, featured, created_at, updated_at, product_images(id, product_id, path, position, alt)";

/** Lecturas del panel: usan la sesión del administrador (RLS le deja ver también borradores). */
export async function adminCategories(): Promise<CategoryRow[]> {
  await connection(); // datos por usuario: nunca se prerenderizan
  if (!supabaseConfig) return []; // el panel muestra la guía de conexión; no hay nada que leer
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("categories")
    .select("id, slug, name, sort_order, active")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return (data ?? []) as CategoryRow[];
}

export async function adminProducts(): Promise<ProductWithImages[]> {
  await connection();
  if (!supabaseConfig) return [];
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .order("created_at", { ascending: false });
  return ((data ?? []) as ProductWithImages[]).map(sortImages);
}

export async function adminProduct(id: string): Promise<ProductWithImages | null> {
  await connection();
  if (!supabaseConfig) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return data ? sortImages(data as ProductWithImages) : null;
}

function sortImages(p: ProductWithImages): ProductWithImages {
  return {
    ...p,
    product_images: [...p.product_images].sort((a, b) => a.position - b.position),
  };
}
