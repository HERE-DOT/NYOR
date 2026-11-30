import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHeader } from "@/components/admin/page-header";
import { ConfirmSubmit } from "@/components/admin/ui";
import { adminCategories, adminProduct } from "@/lib/catalog/admin";
import { publicImageUrl } from "@/lib/supabase/config";
import { deleteProduct } from "../../../actions";
import { ImageManager } from "../image-manager";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditarProductoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nuevo?: string }>;
}) {
  const { id } = await params;
  const { nuevo } = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const [product, categories] = await Promise.all([adminProduct(id), adminCategories()]);
  if (!product) notFound();

  const images = product.product_images.flatMap((img) => {
    const url = publicImageUrl(img.path);
    return url ? [{ id: img.id, url }] : [];
  });
  const first = images[0];

  return (
    <>
      <PageHeader
        title={product.name}
        description={nuevo ? "¡Producto creado! Ahora agrega sus fotos." : undefined}
        actions={
          <Link href="/admin/productos" className="text-sm underline underline-offset-4">
            ← Volver a productos
          </Link>
        }
      />
      <div className="space-y-6">
        <ImageManager
          productId={product.id}
          images={images}
          highlight={Boolean(nuevo) && images.length === 0}
        />
        <ProductForm
          categories={categories}
          product={product}
          previewImage={first ? { url: first.url, alt: product.name } : null}
        />
        <form action={deleteProduct} className="border-chocolate/15 border-t pt-6">
          <input type="hidden" name="id" value={product.id} />
          <ConfirmSubmit
            message={`¿Eliminar «${product.name}» y todas sus fotos? No se puede deshacer.`}
          >
            Eliminar producto
          </ConfirmSubmit>
          <p className="text-chocolate/80 mt-2 text-xs">
            ¿Solo quieres que deje de verse? Apaga «Publicado en la tienda» y queda como
            borrador.
          </p>
        </form>
      </div>
    </>
  );
}
