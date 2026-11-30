import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid } from "@/components/shop/product-grid";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { getCatalog } from "@/lib/catalog/public";

export const metadata: Metadata = {
  title: "Ofertas",
  description: "Descuentos y promociones vigentes de NYOR.",
};

async function Ofertas() {
  const { products } = await getCatalog();
  const enOferta = products
    .filter((p) => p.pricing.discountPct !== null)
    .sort((a, b) => (b.pricing.discountPct ?? 0) - (a.pricing.discountPct ?? 0));
  if (enOferta.length === 0) {
    return (
      <EmptyState title="Sin ofertas por ahora">
        Las promociones vigentes se mostrarán en esta página.
      </EmptyState>
    );
  }
  return <ProductGrid products={enOferta} />;
}

export default function OfertasPage() {
  return (
    <>
      <PageHero eyebrow="Ofertas" title="Descuentos para ti" />
      <section className="py-12 sm:py-20">
        <Container>
          <Suspense
            fallback={<p className="text-chocolate/80 text-center">Cargando ofertas…</p>}
          >
            <Ofertas />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
