import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHero } from "@/components/ui/page-hero";
import { CatalogBrowser } from "@/components/shop/catalog-browser";
import { getCatalog } from "@/lib/catalog/public";

export const metadata: Metadata = {
  title: "Tienda",
  description:
    "Catálogo multimarca de NYOR: moda, perfumería, belleza y cuidado, calzado y accesorios.",
};

async function Catalogo() {
  const { available, categories, products } = await getCatalog();
  if (!available || products.length === 0) {
    return (
      <EmptyState title="Catálogo en preparación">
        Todavía no hay productos publicados. Cuando estén listos los verás aquí, con su
        precio y disponibilidad.
      </EmptyState>
    );
  }
  return (
    <Suspense fallback={null}>
      <CatalogBrowser
        categories={categories.filter((c) => products.some((p) => p.categoryId === c.id))}
        products={products}
      />
    </Suspense>
  );
}

export default function TiendaPage() {
  return (
    <>
      <PageHero eyebrow="Tienda" title="Todo NYOR en un solo lugar">
        Moda, perfumería, belleza, calzado y accesorios de varias marcas, reunidos aquí.
      </PageHero>
      <section className="py-12 sm:py-20">
        <Container>
          <Suspense
            fallback={
              <p className="text-chocolate/80 text-center">Cargando el catálogo…</p>
            }
          >
            <Catalogo />
          </Suspense>
        </Container>
      </section>
    </>
  );
}
