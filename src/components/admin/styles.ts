import { cn } from "@/lib/cn";

export type AdminTone = "primary" | "rosa" | "ghost" | "danger";

const tones: Record<AdminTone, string> = {
  primary: "bg-chocolate text-marfil hover:bg-chocolate/90",
  rosa: "bg-rosa text-chocolate hover:bg-rosa/80",
  ghost: "border border-chocolate/30 text-chocolate hover:bg-chocolate/5",
  danger: "border border-red-800/40 text-red-900 hover:bg-red-50",
};

/** Clases de botón del panel. Vive aparte (sin "use client") para poder usarse desde páginas de servidor. */
export function adminButton(tone: AdminTone = "primary", className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
    tones[tone],
    className,
  );
}
