import { z } from "zod";

/** "Perfumería & Moda" → "perfumeria-moda" (sin tildes, solo a-z 0-9 y guiones). */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/**
 * Pesos colombianos escritos por una persona: "$ 1.250.000" → 1250000.
 * Los puntos son separador de miles. Una coma indica decimales: se rechaza (solo pesos enteros).
 * Devuelve null si está vacío; NaN si no es válido.
 */
export function parsePesos(raw: string): number | null {
  const text = raw.trim();
  if (text === "") return null;
  if (text.includes(",")) return Number.NaN;
  const digits = text.replace(/[\s$.]/g, "");
  if (!/^\d+$/.test(digits)) return Number.NaN;
  return Number(digits);
}

/** Entrada <input type="datetime-local"> (hora de Colombia, UTC−5 sin horario de verano) → ISO UTC. */
export function bogotaLocalToISO(local: string): string | null {
  const text = local.trim();
  if (text === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return null;
  const d = new Date(`${text}:00-05:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO UTC → valor para <input type="datetime-local"> en hora de Colombia. */
export function isoToBogotaLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() - 5 * 3600_000);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 16);
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

const pesos = (label: string) =>
  z.string().transform((v, ctx) => {
    const n = parsePesos(v);
    if (n !== null && Number.isNaN(n)) {
      ctx.addIssue({
        code: "custom",
        message: `${label}: escribe pesos enteros, sin decimales`,
      });
      return z.NEVER;
    }
    return n;
  });

const localDate = (label: string) =>
  z.string().transform((v, ctx) => {
    if (v.trim() === "") return null;
    const iso = bogotaLocalToISO(v);
    if (!iso) {
      ctx.addIssue({ code: "custom", message: `${label}: fecha no válida` });
      return z.NEVER;
    }
    return iso;
  });

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(60, "Máximo 60 caracteres"),
  sortOrder: z.coerce
    .number({ error: "El orden debe ser un número" })
    .int("El orden debe ser un número entero")
    .min(0)
    .max(9999),
  active: z.boolean(),
});

export const productSchema = z
  .object({
    name: z.string().trim().min(1, "Escribe el nombre").max(120, "Máximo 120 caracteres"),
    brand: optionalText(60),
    description: optionalText(4000),
    categoryId: z.uuid("Elige una categoría"),
    price: pesos("Precio")
      .refine((n) => n !== null && n >= 1, "Escribe el precio")
      .refine((n) => n === null || n <= 100_000_000, "El precio es demasiado alto"),
    offerPrice: pesos("Precio de oferta"),
    offerStartsAt: localDate("Inicio de la oferta"),
    offerEndsAt: localDate("Fin de la oferta"),
    stock: z.coerce
      .number({ error: "El stock debe ser un número" })
      .int("El stock debe ser un número entero")
      .min(0, "El stock no puede ser negativo")
      .max(100_000),
    active: z.boolean(),
    featured: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.offerPrice !== null && v.price !== null && v.offerPrice >= v.price) {
      ctx.addIssue({
        code: "custom",
        path: ["offerPrice"],
        message: "El precio de oferta debe ser menor que el precio normal",
      });
    }
    if (v.offerPrice === null && (v.offerStartsAt || v.offerEndsAt)) {
      ctx.addIssue({
        code: "custom",
        path: ["offerPrice"],
        message: "Pusiste fechas de oferta: escribe también el precio de oferta",
      });
    }
    if (v.offerStartsAt && v.offerEndsAt && v.offerEndsAt <= v.offerStartsAt) {
      ctx.addIssue({
        code: "custom",
        path: ["offerEndsAt"],
        message: "El fin de la oferta debe ser posterior al inicio",
      });
    }
  });

export type ProductInput = z.infer<typeof productSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;

/** Convierte un FormData en un objeto plano (los checkbox marcados llegan como "on"). */
export function formToObject(form: FormData, checkboxes: string[] = []) {
  const out: Record<string, string | boolean> = {};
  for (const [k, v] of form.entries()) if (typeof v === "string") out[k] = v;
  for (const c of checkboxes) out[c] = form.get(c) === "on";
  return out;
}

export const imagePathSchema = (productId: string) =>
  z
    .string()
    .regex(
      new RegExp(`^products/${productId}/[0-9a-f-]{36}\\.(webp|jpe?g|png)$`),
      "Ruta de imagen no válida",
    );

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGES_PER_PRODUCT = 8;
