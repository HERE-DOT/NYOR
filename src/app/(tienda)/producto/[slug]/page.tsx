import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductGrid } from "@/components/shop/product-grid";
import { Price } from "@/components/shop/price";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { getCatalog } from "@/lib/catalog/public";

export async function generateMetadata({
  params,
}: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  return p
    ? { title: p.name, description: p.description?.slice(0, 160) ?? undefined }
    : { title: "Producto" };
}

async function Detalle({ params }: { params: PageProps<"/producto/[slug]">["params"] }) {
  const { slug } = await params;
  const { products, categories } = await getCatalog();
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const categoria = categories.find((c) => c.id === p.categoryId);
  const parecidos = products
    .filter((x) => x.categoryId === p.categoryId && x.id !== p.id)
    .slice(0, 4);

  const stockText =
    p.stock <= 0
      ? "Agotado por ahora"
      : p.stock <= 3
        ? `Últimas ${p.stock} unidades`
        : "Disponible";

  return (
    <>
      <Container className="py-10 sm:py-16">
        <nav aria-label="Ruta" className="mb-6 text-sm">
          <Link href="/tienda" className="underline-offset-4 hover:underline">
            Tienda
          </Link>
          {categoria ? (
            <>
              {" / "}
              <Link
                href={`/tienda?categoria=${categoria.slug}`}
                className="underline-offset-4 hover:underline"
              >
                {categoria.name}
              </Link>
            </>
          ) : null}
        </nav>
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery images={p.images} name={p.name} />
          <div>
            {p.brand ? <Eyebrow>{p.brand}</Eyebrow> : null}
            <h1 className="mt-4 text-4xl sm:text-5xl">{p.name}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Price pricing={p.pricing} size="lg" />
              {p.pricing.discountPct !== null ? (
                <span className="bg-chocolate text-marfil rounded-full px-3 py-1 text-sm">
                  −{p.pricing.discountPct}%
                </span>
              ) : null}
            </div>
            <p className="mt-4 text-sm font-medium">{stockText}</p>
            {p.description ? (
              <p className="mt-8 max-w-xl whitespace-pre-line">{p.description}</p>
            ) : null}
            <div className="border-dorado/50 mt-10 max-w-xl rounded-3xl border bg-white/60 p-6">
              <p className="font-serif text-2xl">La compra en línea llega muy pronto</p>
              <p className="mt-2 text-sm">
                Estamos terminando el carrito y los pagos. Mientras tanto, puedes seguir
                explorando el catálogo.
              </p>
              <ButtonLink href="/tienda" variant="outline" className="mt-5">
                Seguir explorando
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
      {parecidos.length > 0 ? (
        <section aria-labelledby="parecidos" className="border-dorado/30 border-t py-14">
          <Container>
            <h2 id="parecidos" className="mb-8 text-3xl sm:text-4xl">
              También te puede gustar
            </h2>
            <ProductGrid products={parecidos} />
          </Container>
        </section>
      ) : null}
    </>
  );
}

export default function ProductoPage({ params }: PageProps<"/producto/[slug]">) {
  return (
    <Suspense
      fallback={<p className="text-chocolate/80 py-20 text-center">Cargando producto…</p>}
    >
      <Detalle params={params} />
    </Suspense>
  );
}
