import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { adminButton } from "@/components/admin/styles";
import { adminCategories } from "@/lib/catalog/admin";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NuevoProductoPage() {
  const categories = await adminCategories();
  return (
    <>
      <PageHeader
        title="Nuevo producto"
        description="Primero los datos; en el siguiente paso agregas las fotos."
      />
      {categories.length === 0 ? (
        <div className="border-dorado/60 rounded-3xl border bg-white/70 p-7">
          <p>Antes de crear productos necesitas al menos una categoría.</p>
          <Link href="/admin/categorias" className={adminButton("rosa", "mt-4")}>
            Crear categorías
          </Link>
        </div>
      ) : (
        <ProductForm categories={categories} />
      )}
    </>
  );
}
