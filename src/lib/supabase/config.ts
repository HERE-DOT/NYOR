/**
 * Configuración PÚBLICA de Supabase (URL + llave pública/anon). Estas dos son seguras para el
 * navegador: lo que protege los datos son las políticas RLS de la base, no el secreto de la llave.
 * NUNCA pongas aquí la `service_role` ni una llave secreta.
 * Se leen con referencia estática a process.env.NEXT_PUBLIC_* para que Next las incruste.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
const key = (
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)?.trim();

export type SupabaseConfig = { url: string; key: string };

/** null cuando Supabase aún no está configurado: el sitio sigue funcionando sin catálogo. */
export const supabaseConfig: SupabaseConfig | null = url && key ? { url, key } : null;

export const PRODUCT_IMAGES_BUCKET = "product-images";

/** URL pública de una foto guardada en Storage. */
export function publicImageUrl(path: string): string | null {
  if (!supabaseConfig) return null;
  const safe = path.split("/").map(encodeURIComponent).join("/");
  return `${supabaseConfig.url}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${safe}`;
}
