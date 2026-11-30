import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid } from "@/components/shop/product-grid";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { getCatalog } from "@/lib/catalog/public";

export const metadata: Metadata = {
  title: "Novedades",
  description: "Lo último que llega a NYOR.",
};

async function Novedades() {
  const { products } = await getCatalog();
  if (products.length === 0) {
    return (
      <EmptyState title="Aún no hay novedades">
        Cuando lleguen productos nuevos aparecerán aquí.
      </EmptyState>
    );
  }
  return <ProductGrid products={products.slice(0, 16)} />;
}

export default function NovedadesPage() {
  return (
    <>
      <PageHero eyebrow="Novedades" title="Lo que acaba de llegar" />
      <section className="py-12 sm:py-20">
        <Container>
          <Suspense
            fallback={
              <p className="text-chocolate/80 text-center">Cargando novedades…</p>
            }
          >
            <Novedades />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
