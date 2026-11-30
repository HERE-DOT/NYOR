import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { SetupNeeded } from "@/components/admin/setup-needed";
import { adminButton } from "@/components/admin/styles";
import { Logo } from "@/components/brand/logo";
import { requireStaff } from "@/lib/auth/staff";
import { supabaseConfig } from "@/lib/supabase/config";
import { signOut } from "../actions";

async function Shell({ children }: { children: ReactNode }) {
  if (!supabaseConfig) return <SetupNeeded />;
  const staff = await requireStaff();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[15rem_1fr] lg:gap-10 lg:py-8">
      <aside className="lg:sticky lg:top-8 lg:self-start">
        <div className="mb-4 flex items-center justify-between gap-4 lg:mb-8 lg:block">
          <Link
            href="/admin"
            aria-label="NYOR — resumen del panel"
            className="inline-block"
          >
            <Logo variant="wordmark" tone="onLight" label={null} className="h-7 w-auto" />
          </Link>
          <p className="text-chocolate/80 text-xs lg:mt-2">Panel de administración</p>
        </div>
        <AdminNav />
        <div className="border-chocolate/15 mt-4 hidden border-t pt-4 lg:block">
          <Link
            href="/"
            target="_blank"
            className="hover:bg-chocolate/10 flex min-h-11 items-center rounded-2xl px-5 text-sm"
          >
            Ver la tienda ↗
          </Link>
          <p className="text-chocolate/80 truncate px-5 pt-3 text-xs">{staff.email}</p>
          <form action={signOut} className="px-2 pt-2">
            <button type="submit" className={adminButton("ghost", "w-full")}>
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
      <div id="contenido" className="min-w-0 pb-16">
        {children}
        <form action={signOut} className="mt-10 lg:hidden">
          <button type="submit" className={adminButton("ghost")}>
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={<p className="text-chocolate/80 p-10 text-center">Cargando el panel…</p>}
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
