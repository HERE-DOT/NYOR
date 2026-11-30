"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

/** Cliente del navegador (sesión del administrador). Solo se usa para subir fotos a Storage. */
export function createBrowserSupabase() {
  if (!supabaseConfig) throw new Error("Supabase no está configurado.");
  return createBrowserClient(supabaseConfig.url, supabaseConfig.key);
}
