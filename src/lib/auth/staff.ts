import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseConfig } from "@/lib/supabase/config";
import { createSessionClient } from "@/lib/supabase/server";

export type StaffSession = { userId: string; email: string | null };

/**
 * Devuelve la persona con sesión SI es personal autorizado (fila en `staff`); si no, null.
 * Usa getUser() (valida el token contra Supabase), nunca getSession().
 * La autorización real vive aquí y en las políticas RLS; el proxy es solo una primera barrera.
 */
export const getStaff = cache(async (): Promise<StaffSession | null> => {
  if (!supabaseConfig) return null;
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: row } = await supabase
    .from("staff")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  return row ? { userId: data.user.id, email: data.user.email ?? null } : null;
});

/** Para páginas y acciones del panel: sin permiso, se manda al login. */
export async function requireStaff(): Promise<StaffSession> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}
