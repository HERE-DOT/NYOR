import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SetupNeeded } from "@/components/admin/setup-needed";
import { Logo } from "@/components/brand/logo";
import { getStaff } from "@/lib/auth/staff";
import { supabaseConfig } from "@/lib/supabase/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

async function LoginGate() {
  if (!supabaseConfig) return <SetupNeeded />;
  if (await getStaff()) redirect("/admin");
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Logo variant="full" tone="onLight" label="NYOR" className="mx-auto mb-8 w-56" />
      <div className="border-chocolate/15 rounded-3xl border bg-white/70 p-7">
        <h1 className="font-serif text-3xl">Panel de administración</h1>
        <p className="text-chocolate/80 mt-1 mb-6 text-sm">
          Solo para el equipo de NYOR.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginGate />
    </Suspense>
  );
}
