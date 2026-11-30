import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { adminButton } from "@/components/admin/styles";
import { Badge, Card } from "@/components/admin/ui";
import { adminCategories, adminProducts } from "@/lib/catalog/admin";
import { formatCOP } from "@/lib/format";
import { offerStatus } from "@/lib/pricing";

const LOW_STOCK = 3;

export default async function ResumenPage() {
  const [products, categories] = await Promise.all([adminProducts(), adminCategories()]);
  const now = new Date();
  const activos = products.filter((p) => p.active);
  const borradores = products.filter((p) => !p.active);
  const conOferta = products.filter((p) => offerStatus(p, now) === "active");
  const agotados = products.filter((p) => p.stock === 0);
  const pocoStock = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK);
  const sinFoto = products.filter((p) => p.product_images.length === 0);

  const stats = [
    {
      label: "Productos publicados",
      value: activos.length,
      href: "/admin/productos?estado=activos",
    },
    {
      label: "En borrador",
      value: borradores.length,
      href: "/admin/productos?estado=borradores",
    },
    { label: "Con oferta vigente", value: conOferta.length, href: "/admin/ofertas" },
    {
      label: "Agotados",
      value: agotados.length,
      href: "/admin/productos?estado=agotados",
    },
  ];

  return (
    <>
      <PageHeader
        title="Resumen"
        description="Así va tu catálogo hoy."
        actions={
          <Link href="/admin/productos/nuevo" className={adminButton("primary")}>
            + Nuevo producto
          </Link>
        }
      />

      {categories.length === 0 ? (
        <Card title="Empieza por las categorías" className="border-dorado/60 mb-6">
          <p>
            Aún no tienes categorías. Créalas primero (Perfumería, Moda…) y luego agrega
            productos.
          </p>
          <Link href="/admin/categorias" className={adminButton("rosa", "mt-4")}>
            Crear categorías
          </Link>
        </Card>
      ) : null}

      <ul className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className="border-chocolate/15 hover:border-dorado block rounded-3xl border bg-white/70 p-5 transition-colors"
            >
              <span className="font-serif text-5xl">{s.value}</span>
              <span className="text-chocolate/80 mt-1 block text-sm">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Necesitan atención">
          {pocoStock.length + agotados.length + sinFoto.length === 0 ? (
            <p className="text-chocolate/80">Todo en orden. 🎉</p>
          ) : (
            <ul className="divide-chocolate/10 divide-y">
              {[
                ...agotados.map((p) => ({ p, motivo: "Agotado", tone: "warn" as const })),
                ...pocoStock.map((p) => ({
                  p,
                  motivo: `Quedan ${p.stock}`,
                  tone: "warn" as const,
                })),
                ...sinFoto.map((p) => ({ p, motivo: "Sin foto", tone: "rosa" as const })),
              ]
                .slice(0, 10)
                .map(({ p, motivo, tone }) => (
                  <li
                    key={`${p.id}-${motivo}`}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <Link
                      href={`/admin/productos/${p.id}`}
                      className="min-w-0 truncate hover:underline"
                    >
                      {p.name}
                    </Link>
                    <Badge tone={tone}>{motivo}</Badge>
                  </li>
                ))}
            </ul>
          )}
        </Card>

        <Card title="Ofertas vigentes">
          {conOferta.length === 0 ? (
            <p className="text-chocolate/80">No hay ofertas activas ahora mismo.</p>
          ) : (
            <ul className="divide-chocolate/10 divide-y">
              {conOferta.slice(0, 8).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link
                    href={`/admin/productos/${p.id}`}
                    className="min-w-0 truncate hover:underline"
                  >
                    {p.name}
                  </Link>
                  <span className="shrink-0 text-sm">
                    <s className="text-chocolate/80">{formatCOP(p.price_cop)}</s>{" "}
                    <strong>{formatCOP(p.offer_price_cop ?? p.price_cop)}</strong>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/ofertas" className={adminButton("ghost", "mt-4")}>
            Gestionar ofertas
          </Link>
        </Card>
      </div>
    </>
  );
}
