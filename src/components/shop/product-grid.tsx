import type { CatalogProduct } from "@/lib/catalog/types";
import { ProductCard } from "./product-card";

export function toCardData(p: CatalogProduct) {
  return {
    name: p.name,
    brand: p.brand,
    image: p.images[0] ?? null,
    pricing: p.pricing,
    stock: p.stock,
  };
}

export function ProductGrid({ products }: { products: CatalogProduct[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={toCardData(p)} href={`/producto/${p.slug}`} />
        </li>
      ))}
    </ul>
  );
}
