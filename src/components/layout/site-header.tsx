import { mainNav } from "@/config/site";
import { Container } from "@/components/ui/container";
import { MobileNav } from "./mobile-nav";
import { Suspense } from "react";
import { NavLinks, NavLinksStatic } from "./nav-links";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="bg-marfil/85 sticky top-0 z-40 backdrop-blur">
      <Container className="relative flex h-18 items-center justify-between">
        <Wordmark />
        <nav aria-label="Principal" className="hidden md:block">
          <Suspense
            fallback={
              <NavLinksStatic items={mainNav} className="flex items-center gap-9" />
            }
          >
            <NavLinks items={mainNav} className="flex items-center gap-9" />
          </Suspense>
        </nav>
        <MobileNav items={mainNav} />
      </Container>
      {/* Filete dorado metálico */}
      <div aria-hidden className="bg-oro h-px w-full" />
    </header>
  );
}
