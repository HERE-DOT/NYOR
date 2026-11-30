import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/** Cabecera + contenido + pie de la tienda pública. El panel de administración NO lo usa. */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="bg-chocolate text-marfil sr-only z-50 rounded-full px-5 py-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
