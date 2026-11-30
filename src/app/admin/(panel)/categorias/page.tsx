import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { Card } from "@/components/admin/ui";
import { adminCategories, adminProducts } from "@/lib/catalog/admin";
import { CategoryRowForm, NewCategoryForm } from "./category-forms";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriasPage() {
  const [categories, products] = await Promise.all([adminCategories(), adminProducts()]);
  const counts = new Map<string, number>();
  for (const p of products)
    counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);

  return (
    <>
      <PageHeader
        title="Categorías"
        description="Organizan tu tienda. Las categorías ocultas (y sus productos) no se muestran al público."
      />
      <Card title="Nueva categoría" className="mb-6">
        <NewCategoryForm />
      </Card>
      {categories.length === 0 ? (
        <p className="text-chocolate/80">
          Aún no hay categorías. Crea la primera arriba.
        </p>
      ) : (
        <ul className="space-y-4">
          {categories.map((c) => (
            <CategoryRowForm
              key={c.id}
              category={c}
              productCount={counts.get(c.id) ?? 0}
            />
          ))}
        </ul>
      )}
    </>
  );
}
