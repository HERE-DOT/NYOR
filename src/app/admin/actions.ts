"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/staff";
import { CATALOG_TAG } from "@/lib/catalog/public";
import { discountPercent, offerFromPercent } from "@/lib/pricing";
import { PRODUCT_IMAGES_BUCKET, supabaseConfig } from "@/lib/supabase/config";
import { createSessionClient } from "@/lib/supabase/server";
import {
  MAX_IMAGES_PER_PRODUCT,
  bogotaLocalToISO,
  categorySchema,
  formToObject,
  imagePathSchema,
  parsePesos,
  productSchema,
  slugify,
} from "@/lib/validation/catalog";
import type { ActionState } from "./actions-shared";

const fail = (
  message: string,
  fieldErrors?: ActionState["fieldErrors"],
): ActionState => ({
  ok: false,
  message,
  fieldErrors,
});
const done = (message: string): ActionState => ({ ok: true, message, nonce: Date.now() });

/** Traduce errores de Postgres a mensajes humanos sin filtrar detalles internos. */
function dbMessage(error: { code?: string; message?: string }): string {
  console.error("[admin] error de base de datos:", error.code);
  switch (error.code) {
    case "23505":
      return "Ya existe un registro con ese nombre o enlace.";
    case "23503":
      return "No se puede borrar: todavía hay productos en esta categoría. Muévelos o desactívala.";
    case "23514":
      return "Algún valor no es válido (revisa precios, oferta, fechas y stock).";
    case "42501":
      return "Tu cuenta no tiene permiso para hacer esto.";
    default:
      return "No se pudo guardar. Inténtalo de nuevo.";
  }
}

const invalidate = () => updateTag(CATALOG_TAG);

/* ───────────────────────── Sesión ───────────────────────── */

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido")),
  password: z.string().min(1, "Escribe tu contraseña").max(200),
});

export async function signIn(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!supabaseConfig) return fail("El panel aún no está conectado a Supabase.");
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success)
    return fail("Revisa los datos.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return fail("Correo o contraseña incorrectos.");

  const { data: staff } = await supabase
    .from("staff")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!staff) {
    await supabase.auth.signOut();
    return fail("Esta cuenta no tiene permiso para entrar al panel.");
  }
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ───────────────────────── Categorías ───────────────────────── */

export async function createCategory(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const parsed = categorySchema.safeParse(formToObject(formData, ["active"]));
  if (!parsed.success)
    return fail("Revisa los datos.", z.flattenError(parsed.error).fieldErrors);

  const base = slugify(parsed.data.name);
  if (!base) return fail("El nombre necesita al menos una letra o número.");
  const supabase = await createSessionClient();

  for (const slug of [base, `${base}-${randomBytes(2).toString("hex")}`]) {
    const { error } = await supabase.from("categories").insert({
      slug,
      name: parsed.data.name,
      sort_order: parsed.data.sortOrder,
      active: parsed.data.active,
    });
    if (!error) {
      invalidate();
      return done(`Categoría «${parsed.data.name}» creada.`);
    }
    if (error.code !== "23505") return fail(dbMessage(error));
  }
  return fail("No se pudo crear la categoría. Inténtalo de nuevo.");
}

export async function updateCategory(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Categoría no válida.");
  const parsed = categorySchema.safeParse(formToObject(formData, ["active"]));
  if (!parsed.success)
    return fail("Revisa los datos.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      sort_order: parsed.data.sortOrder,
      active: parsed.data.active,
    })
    .eq("id", id.data);
  if (error) return fail(dbMessage(error));
  invalidate();
  return done("Cambios guardados.");
}

export async function deleteCategory(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Categoría no válida.");
  const supabase = await createSessionClient();
  const { error } = await supabase.from("categories").delete().eq("id", id.data);
  if (error) return fail(dbMessage(error));
  invalidate();
  return done("Categoría eliminada.");
}

/* ───────────────────────── Productos ───────────────────────── */

const PRODUCT_CHECKBOXES = ["active", "featured"];

function productRow(d: z.infer<typeof productSchema>) {
  return {
    name: d.name,
    brand: d.brand,
    description: d.description,
    category_id: d.categoryId,
    price_cop: d.price,
    offer_price_cop: d.offerPrice,
    offer_starts_at: d.offerPrice === null ? null : d.offerStartsAt,
    offer_ends_at: d.offerPrice === null ? null : d.offerEndsAt,
    stock: d.stock,
    active: d.active,
    featured: d.featured,
  };
}

export async function createProduct(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const parsed = productSchema.safeParse(formToObject(formData, PRODUCT_CHECKBOXES));
  if (!parsed.success)
    return fail("Revisa los campos marcados.", z.flattenError(parsed.error).fieldErrors);

  const base = slugify(parsed.data.name);
  if (!base) return fail("El nombre necesita al menos una letra o número.");
  const supabase = await createSessionClient();

  let newId: string | null = null;
  for (const slug of [base, `${base}-${randomBytes(2).toString("hex")}`]) {
    const { data, error } = await supabase
      .from("products")
      .insert({ slug, ...productRow(parsed.data) })
      .select("id")
      .single();
    if (!error && data) {
      newId = data.id as string;
      break;
    }
    if (error && error.code !== "23505") return fail(dbMessage(error));
  }
  if (!newId) return fail("No se pudo crear el producto. Inténtalo de nuevo.");
  invalidate();
  redirect(`/admin/productos/${newId}?nuevo=1`);
}

export async function updateProduct(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Producto no válido.");
  const parsed = productSchema.safeParse(formToObject(formData, PRODUCT_CHECKBOXES));
  if (!parsed.success)
    return fail("Revisa los campos marcados.", z.flattenError(parsed.error).fieldErrors);

  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("products")
    .update(productRow(parsed.data))
    .eq("id", id.data);
  if (error) return fail(dbMessage(error));
  invalidate();
  return done("Producto guardado.");
}

/** Publicar / ocultar desde la lista (formulario simple). */
export async function toggleProductActive(formData: FormData): Promise<void> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const active = formData.get("active") === "true";
  const supabase = await createSessionClient();
  const { error } = await supabase.from("products").update({ active }).eq("id", id.data);
  if (error) console.error("[admin] toggle:", error.code);
  invalidate();
}

export async function deleteProduct(formData: FormData): Promise<void> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createSessionClient();

  const { data: imgs } = await supabase
    .from("product_images")
    .select("path")
    .eq("product_id", id.data);
  const paths = ((imgs ?? []) as { path: string }[]).map((i) => i.path);
  if (paths.length > 0) await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);

  const { error } = await supabase.from("products").delete().eq("id", id.data);
  if (error) console.error("[admin] borrar producto:", error.code);
  invalidate();
  redirect("/admin/productos");
}

/* ───────────────────────── Fotos ───────────────────────── */

/** Las fotos ya se subieron desde el navegador; aquí solo se registran (validando la ruta). */
export async function registerImages(
  productId: string,
  paths: string[],
): Promise<ActionState> {
  await requireStaff();
  const pid = z.uuid().safeParse(productId);
  if (!pid.success) return fail("Producto no válido.");
  const pathSchema = imagePathSchema(pid.data);
  const clean = paths.filter((p) => pathSchema.safeParse(p).success);
  if (clean.length === 0 || clean.length !== paths.length)
    return fail("Alguna foto no es válida.");

  const supabase = await createSessionClient();
  const { data: existing } = await supabase
    .from("product_images")
    .select("position")
    .eq("product_id", pid.data);
  const positions = ((existing ?? []) as { position: number }[]).map((r) => r.position);
  if (positions.length + clean.length > MAX_IMAGES_PER_PRODUCT)
    return fail(`Máximo ${MAX_IMAGES_PER_PRODUCT} fotos por producto.`);

  const start = positions.length ? Math.max(...positions) + 1 : 0;
  const { error } = await supabase
    .from("product_images")
    .insert(
      clean.map((path, i) => ({ product_id: pid.data, path, position: start + i })),
    );
  if (error) return fail(dbMessage(error));
  invalidate();
  return done(clean.length === 1 ? "Foto agregada." : `${clean.length} fotos agregadas.`);
}

export async function deleteImage(formData: FormData): Promise<void> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("product_images")
    .select("path")
    .eq("id", id.data)
    .maybeSingle();
  if (!data) return;
  await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([(data as { path: string }).path]);
  await supabase.from("product_images").delete().eq("id", id.data);
  invalidate();
}

/** La foto elegida pasa a ser la principal (posición 0); las demás conservan su orden. */
export async function setMainImage(formData: FormData): Promise<void> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createSessionClient();
  const { data: img } = await supabase
    .from("product_images")
    .select("product_id")
    .eq("id", id.data)
    .maybeSingle();
  if (!img) return;
  const productId = (img as { product_id: string }).product_id;
  const { data: all } = await supabase
    .from("product_images")
    .select("id, position")
    .eq("product_id", productId)
    .order("position", { ascending: true });
  const ordered = ((all ?? []) as { id: string }[]).map((r) => r.id);
  const next = [id.data, ...ordered.filter((x) => x !== id.data)];
  await Promise.all(
    next.map((imageId, position) =>
      supabase.from("product_images").update({ position }).eq("id", imageId),
    ),
  );
  invalidate();
}

/* ───────────────────────── Ofertas ───────────────────────── */

const offerDates = z.object({
  start: z.string().transform((v) => bogotaLocalToISO(v)),
  end: z.string().transform((v) => bogotaLocalToISO(v)),
});

function readOfferWindow(
  formData: FormData,
): { start: string | null; end: string | null } | string {
  const parsed = offerDates.safeParse({
    start: String(formData.get("start") ?? ""),
    end: String(formData.get("end") ?? ""),
  });
  if (!parsed.success) return "Fechas no válidas.";
  const { start, end } = parsed.data;
  if (start && end && end <= start)
    return "El fin de la oferta debe ser posterior al inicio.";
  return { start, end };
}

/** Crea o cambia la oferta de UN producto: por precio exacto o por % de descuento. */
export async function saveOffer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Producto no válido.");
  const window = readOfferWindow(formData);
  if (typeof window === "string") return fail(window);

  const supabase = await createSessionClient();
  const { data: product } = await supabase
    .from("products")
    .select("price_cop")
    .eq("id", id.data)
    .maybeSingle();
  if (!product) return fail("Producto no encontrado.");
  const price = (product as { price_cop: number }).price_cop;

  let offer: number | null;
  if (formData.get("mode") === "percent") {
    offer = offerFromPercent(price, Number(formData.get("value")));
    if (offer === null) return fail("Escribe un descuento entre 1% y 95%.");
  } else {
    offer = parsePesos(String(formData.get("value") ?? ""));
    if (offer === null || Number.isNaN(offer))
      return fail("Escribe el precio de oferta en pesos enteros.");
    if (offer >= price)
      return fail("El precio de oferta debe ser menor que el precio normal.");
    if (offer < 1) return fail("El precio de oferta debe ser mayor que cero.");
  }

  const { error } = await supabase
    .from("products")
    .update({
      offer_price_cop: offer,
      offer_starts_at: window.start,
      offer_ends_at: window.end,
    })
    .eq("id", id.data);
  if (error) return fail(dbMessage(error));
  invalidate();
  return done(`Oferta guardada (${discountPercent(price, offer)}% de descuento).`);
}

export async function clearOffer(formData: FormData): Promise<void> {
  await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createSessionClient();
  await supabase
    .from("products")
    .update({ offer_price_cop: null, offer_starts_at: null, offer_ends_at: null })
    .eq("id", id.data);
  invalidate();
}

/** Aplica un % de descuento a TODOS los productos de una categoría. */
export async function applyCategoryOffer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();
  const categoryId = z.uuid().safeParse(formData.get("categoryId"));
  if (!categoryId.success) return fail("Elige una categoría.");
  const percent = Number(formData.get("percent"));
  if (!Number.isInteger(percent) || percent < 1 || percent > 95)
    return fail("Escribe un descuento entero entre 1% y 95%.");
  const window = readOfferWindow(formData);
  if (typeof window === "string") return fail(window);

  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("products")
    .select("id, price_cop")
    .eq("category_id", categoryId.data)
    .limit(500);
  const rows = (data ?? []) as { id: string; price_cop: number }[];
  if (rows.length === 0) return fail("Esa categoría no tiene productos todavía.");

  let applied = 0;
  for (const row of rows) {
    const offer = offerFromPercent(row.price_cop, percent);
    if (offer === null) continue;
    const { error } = await supabase
      .from("products")
      .update({
        offer_price_cop: offer,
        offer_starts_at: window.start,
        offer_ends_at: window.end,
      })
      .eq("id", row.id);
    if (!error) applied += 1;
  }
  invalidate();
  return applied > 0
    ? done(
        `Oferta de ${percent}% aplicada a ${applied} producto${applied === 1 ? "" : "s"}.`,
      )
    : fail("No se pudo aplicar la oferta a ningún producto.");
}
