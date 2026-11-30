import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

/** Cliente anónimo, sin sesión ni cookies: para lecturas públicas cacheables del catálogo. */
export function createPublicClient() {
  if (!supabaseConfig) return null;
  return createClient(supabaseConfig.url, supabaseConfig.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
