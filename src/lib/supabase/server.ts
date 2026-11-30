import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { supabaseConfig } from "./config";

/** Cliente con la SESIÓN de quien hace la petición (cookies). Las políticas RLS se aplican a su usuario. */
export async function createSessionClient() {
  if (!supabaseConfig) throw new Error("Supabase no está configurado.");
  // Dato por usuario: jamás se prerenderiza ni se precarga (el cliente de Supabase usa la hora).
  await connection();
  const cookieStore = await cookies();
  return createServerClient(supabaseConfig.url, supabaseConfig.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list)
            cookieStore.set(name, value, options);
        } catch {
          // Llamado desde un Server Component (solo lectura): el proxy ya refresca la sesión.
        }
      },
    },
  });
}
